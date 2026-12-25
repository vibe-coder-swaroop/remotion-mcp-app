"""Confine a child process before it runs untrusted work.

Three unprivileged kernel mechanisms are applied, then the target command is exec'd:

* Landlock: the filesystem is invisible except for read-only runtime paths and one writable job directory.
* seccomp:  socket(), ptrace, signals to other processes, leaving the job's process group or session, io_uring,
            namespaces, mounts... fail with EPERM.
* rlimits:  CPU seconds, address space, file size, open files and process count.

All restrictions are inherited by every descendant (LaTeX, dvisvgm, ffmpeg). None needs root or extra
container capabilities. If Landlock or seccomp is unavailable the launcher refuses to run (exit 78).
"""
from __future__ import annotations
import argparse, ctypes, os, platform, resource, struct, sys

EX_CONFIG = 78
_libc = ctypes.CDLL(None, use_errno=True)
PR_SET_NO_NEW_PRIVS, PR_SET_SECCOMP, SECCOMP_MODE_FILTER = 38, 22, 2
READ_EXEC, FILE_BITS = 1 | (1 << 2) | (1 << 3), 1 | (1 << 1) | (1 << 2) | (1 << 14)

# syscall numbers: denied with EPERM. setpgid and setsid are here so that nothing can outlive a cancelled job.
_DENY = {
    "x86_64": (0xC000003E, dict(socket=41, kill=62, ptrace=101, setpgid=109, setsid=112, mount=165, tkill=200, tgkill=234, add_key=248, keyctl=250,
                                unshare=272, perf_event_open=298, setns=308, process_vm_readv=310, process_vm_writev=311, bpf=321, userfaultfd=323,
                                pidfd_send_signal=424, io_uring_setup=425, pidfd_open=434)),
    "aarch64": (0xC00000B7, dict(mount=40, unshare=97, ptrace=117, kill=129, tkill=130, tgkill=131, setpgid=154, setsid=157, socket=198, add_key=217,
                                 keyctl=219, perf_event_open=241, setns=268, process_vm_readv=270, process_vm_writev=271, bpf=280, userfaultfd=282,
                                 pidfd_send_signal=424, io_uring_setup=425, pidfd_open=434)),
}


def landlock_abi() -> int:
    return max(0, _libc.syscall(444, None, ctypes.c_size_t(0), ctypes.c_uint32(1)))


def available() -> tuple[bool, str]:
    if sys.platform != "linux": return False, "sandboxing needs Linux"
    if platform.machine() not in _DENY: return False, f"no seccomp table for {platform.machine()}"
    if landlock_abi() < 1: return False, "the kernel does not provide Landlock"
    return True, f"landlock abi {landlock_abi()} + seccomp + rlimits"


def _check(result: int, what: str) -> int:
    if result < 0: raise OSError(ctypes.get_errno(), f"{what}: {os.strerror(ctypes.get_errno())}")
    return result


def restrict_filesystem(read_only: list[str], read_write: list[str]) -> None:
    abi = landlock_abi()
    handled = (1 << 13) - 1
    if abi >= 2: handled |= 1 << 13
    if abi >= 3: handled |= 1 << 14
    attr = ctypes.create_string_buffer(struct.pack("Q", handled), 8)
    ruleset = _check(_libc.syscall(444, attr, ctypes.c_size_t(8), ctypes.c_uint32(0)), "landlock_create_ruleset")
    for paths, access in ((read_only, READ_EXEC), (read_write, handled)):
        for path in paths:
            if not os.path.exists(path): continue
            fd = os.open(path, os.O_PATH | os.O_CLOEXEC)
            allowed = access & handled & (~0 if os.path.isdir(path) else FILE_BITS)
            rule = ctypes.create_string_buffer(struct.pack("=Qi", allowed, fd), 12)
            _check(_libc.syscall(445, ctypes.c_int(ruleset), ctypes.c_int(1), rule, ctypes.c_uint32(0)), f"landlock_add_rule {path}")
            os.close(fd)
    _check(_libc.syscall(446, ctypes.c_int(ruleset), ctypes.c_uint32(0)), "landlock_restrict_self")
    os.close(ruleset)


def restrict_syscalls() -> None:
    arch, table = _DENY[platform.machine()]
    numbers = sorted(table.values())
    LD, JEQ, JGE, RET = 0x20, 0x15, 0x35, 0x06
    ERRNO_EPERM, KILL, ALLOW = 0x00050001, 0x80000000, 0x7FFF0000
    prog = [(LD, 0, 0, 4), (JEQ, 1, 0, arch), (RET, 0, 0, KILL), (LD, 0, 0, 0), (JGE, 0, 1, 0x40000000), (RET, 0, 0, ERRNO_EPERM)]
    for i, nr in enumerate(numbers): prog.append((JEQ, len(numbers) - i, 0, nr))
    prog += [(RET, 0, 0, ALLOW), (RET, 0, 0, ERRNO_EPERM)]
    raw = b"".join(struct.pack("HBBI", *ins) for ins in prog)
    buf = ctypes.create_string_buffer(raw, len(raw))

    class Fprog(ctypes.Structure): _fields_ = [("len", ctypes.c_ushort), ("filter", ctypes.c_void_p)]
    fprog = Fprog(len(prog), ctypes.addressof(buf))
    _check(_libc.prctl(PR_SET_SECCOMP, ctypes.c_ulong(SECCOMP_MODE_FILTER), ctypes.byref(fprog), ctypes.c_ulong(0), ctypes.c_ulong(0)), "seccomp")


def runtime_paths() -> list[str]:
    here = os.path.dirname(os.path.abspath(__file__))
    paths = ["/usr", "/bin", "/lib", "/lib64", "/etc/fonts", "/etc/ld.so.cache", "/etc/ld.so.conf", "/etc/ld.so.conf.d", "/etc/texmf",
             "/etc/alternatives", "/etc/localtime", "/etc/mime.types", "/var/lib/texmf", "/var/cache/fontconfig", "/proc/cpuinfo", "/proc/meminfo",
             "/sys/devices/system/cpu", "/dev/urandom", "/dev/random", "/dev/zero", sys.prefix, sys.base_prefix,
             os.path.join(here, "engines"), os.path.join(here, "sandbox.py")]
    return sorted(set(paths))


def command(job_dir: str, argv: list[str], *, cpu: int, memory_mb: int, file_mb: int) -> list[str]:
    return [sys.executable, "-I", os.path.abspath(__file__), "--rw", job_dir, "--cpu", str(cpu), "--memory-mb", str(memory_mb), "--file-mb", str(file_mb), "--", *argv]


def main() -> None:
    p = argparse.ArgumentParser()
    p.add_argument("--rw", required=True); p.add_argument("--cpu", type=int, required=True)
    p.add_argument("--memory-mb", type=int, required=True); p.add_argument("--file-mb", type=int, required=True)
    p.add_argument("argv", nargs=argparse.REMAINDER)
    a = p.parse_args(); argv = a.argv[1:] if a.argv[:1] == ["--"] else a.argv
    ok, why = available()
    if not ok: print(f"sandbox unavailable: {why}", file=sys.stderr); sys.exit(EX_CONFIG)
    try:
        # SIGXCPU at the soft CPU limit; SIGKILL two seconds later for a child that ignores it
        for name, soft, hard in (("CPU", a.cpu, a.cpu + 2), ("AS", a.memory_mb << 20, a.memory_mb << 20), ("FSIZE", a.file_mb << 20, a.file_mb << 20), ("NOFILE", 512, 512), ("NPROC", 512, 512), ("CORE", 0, 0)):
            resource.setrlimit(getattr(resource, f"RLIMIT_{name}"), (soft, hard))
        _check(_libc.prctl(PR_SET_NO_NEW_PRIVS, 1, 0, 0, 0), "no_new_privs")
        restrict_filesystem(runtime_paths(), [os.path.realpath(a.rw), "/dev/null"])
        restrict_syscalls()
    except (OSError, ValueError) as exc:
        print(f"sandbox setup failed: {exc}", file=sys.stderr); sys.exit(EX_CONFIG)
    os.execv(argv[0], argv)


if __name__ == "__main__": main()
