"""Manim Community adapter: templates and complete user scenes, both run by the real `manim` CLI inside the sandbox."""
from __future__ import annotations
import ast, json, shutil, sys
from importlib.metadata import PackageNotFoundError, version
from pathlib import Path
from engines import output
from .templates import TEMPLATES, source_for

MEDIA = {"mp4": "video/mp4", "webm": "video/webm", "mov": "video/quicktime", "gif": "image/gif"}


def capabilities() -> dict:
    try: installed = version("manim")
    except PackageNotFoundError: installed = None
    return {"available": installed is not None, "version": installed, "latex": bool(shutil.which("latex") and shutil.which("dvisvgm")), "templates": sorted(TEMPLATES), "formats": sorted(MEDIA)}


def scene_classes(source: str) -> list[str]:
    """Classes that define construct(), in file order. Syntax errors surface before a render slot is used."""
    try: tree = ast.parse(source)
    except SyntaxError as exc: raise ValueError(f"Scene source has a syntax error on line {exc.lineno}: {exc.msg}")
    return [n.name for n in tree.body if isinstance(n, ast.ClassDef) and n.bases and any(isinstance(m, ast.FunctionDef) and m.name == "construct" for m in n.body)]


def run(store, job_id: str, payload: dict, work: Path) -> dict:
    opts = payload["render"]
    source = payload["source"] or source_for(payload)
    found = scene_classes(source)
    scenes = payload["scenes"] or found
    if not scenes: raise ValueError("No Scene class with a construct() method was found")
    if missing := [s for s in scenes if s not in found]: raise ValueError(f"Scene class not found: {', '.join(missing)}. Available: {', '.join(found)}")
    (work / "scene.py").write_text(source, encoding="utf-8")
    (work / "manim.cfg").write_text("[CLI]\ndisable_caching = True\nprogress_bar = none\nverbosity = ERROR\n")
    files = []
    for i, scene in enumerate(scenes):
        store.update(job_id, stage=f"rendering {scene}", progress=10 + int(80 * i / len(scenes)))
        argv = [sys.executable, "-m", "manim", "render", "--format", opts["format"], "--resolution", f"{opts['width']},{opts['height']}", "--fps", str(opts["fps"]), "--media_dir", str(work.resolve() / "media")]
        if opts["transparent"]: argv.append("--transparent")
        store.execute(job_id, [*argv, "scene.py", scene], timeout=opts["timeout"], memory_mb=4096)
        made = [p for p in (work / "media").rglob(f"{scene}*.{opts['format']}") if "partial_movie_files" not in p.parts]
        if not made: raise ValueError(f"{scene} finished without animation; a scene needs at least one play() or wait()")
        files.append(output(made[0], f"{scene}.{opts['format']}", MEDIA[opts["format"]]))
    if len(files) > 1 and payload["combine"] and shutil.which("ffmpeg"):
        (work / "list.txt").write_text("".join(f"file '{Path(f['path']).relative_to(work)}'\n" for f in files))
        store.execute(job_id, [shutil.which("ffmpeg"), "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", "list.txt", "-c", "copy", f"combined.{opts['format']}"], timeout=120, memory_mb=2048)
        files.insert(0, output(work / f"combined.{opts['format']}", f"combined.{opts['format']}", MEDIA[opts["format"]]))
    return {"output_kind": "video", "file_name": files[0]["name"], "outputs": files,
            "result": {"engine": "manim", "version": version("manim"), "scenes": scenes, "width": opts["width"], "height": opts["height"], "fps": opts["fps"], "format": opts["format"], "transparent": opts["transparent"]}}
