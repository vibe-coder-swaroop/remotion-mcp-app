import hashlib
from pathlib import Path


def output(path: Path, name: str, media_type: str, limit_mb: int = 200) -> dict:
    size = path.stat().st_size
    if path.is_symlink() or not path.is_file(): raise ValueError("The engine did not produce a regular file")
    if not 0 < size <= limit_mb << 20: raise ValueError(f"Output size {size} is outside the 1 byte - {limit_mb} MB limit")
    with path.open("rb") as handle: digest = hashlib.file_digest(handle, "sha256").hexdigest()
    return {"path": str(path), "name": name, "media_type": media_type, "bytes": size, "sha256": digest}
