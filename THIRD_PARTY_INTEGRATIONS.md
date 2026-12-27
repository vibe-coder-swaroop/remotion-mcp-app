# Third-party integration and licensing notes

The root `LICENSE` remains MIT for inherited mcp-use Remotion MCP code and existing MIT-licensed files. This repository is a public fork and cannot be relicensed wholesale as proprietary without overriding upstream rights. New standalone original worker files are separately covered by `LICENSES/PROPRIETARY-ADDITIONS.txt`. Third-party content always retains its own license.

| Project | Upstream | License / boundary | Integration approach |
|---|---|---|---|
| Lemo-Opuscar | https://github.com/lemomo-ai/lemo-opuscar | File-specific: code/catalog data MIT; `STYLE.md` and other Markdown docs CC BY-NC 4.0; demo films/posters/stills CC BY 4.0 subject to exclusions; third-party material retains its own terms. | All 99 official `STYLE.md` guides and catalog are bundled under `third_party/lemo-opuscar/`. Preserve upstream LICENSE, credit, CC BY-NC 4.0 notice and modification statement. No demo film/media assets are copied. Commercial use/redistribution of docs beyond upstream's additional permission requires a separate commercial license. |
| Manim Community | https://github.com/ManimCommunity/manim | MIT | Optional Python worker uses fixed ManimCE scene templates; arbitrary user Python is not executed. |
| PixelFx | https://github.com/BigTwoFly/PixelFx | MIT | Original skill guide plus Canvas/SVG fallback; upstream library remains external. |
| librosa | https://github.com/librosa/librosa | ISC | Python worker returns beat/onset timestamps and tempo estimates to Remotion as JSON. |
| Video ShotCraft | https://github.com/Vincentwei1021/video-shotcraft | Apache-2.0 | Original Remotion shot guidance; preserve LICENSE/NOTICE if upstream code is later copied. |
| MCP for Blender | https://github.com/ahujasid/mcp-for-blender | GPL-3.0 | Keep as a separately installed MCP server; do not merge its implementation into this codebase. |
| React Three Rapier | https://github.com/pmndrs/react-three-rapier | MIT | Installed React Three packages provide in-project 3D/physics compositions. |

## Lemo-Opuscar attribution

The bundled catalog and 99 style guides originate from `lemomo-ai/lemo-opuscar` (upstream main branch, retrieved 2026-12-24). Credit as **“Lemo-Opuscar by Lemomo (LemoLab)”**, link https://github.com/lemomo-ai/lemo-opuscar, identify **CC BY-NC 4.0** for the guides, and state if modified. The original upstream `LICENSE` is preserved at `third_party/lemo-opuscar/LICENSE`. Style guides are not relicensed under this repository's root MIT license or proprietary additions notice.

The user has stated that permission to use Lemo-Opuscar was obtained. Keep a copy of any separate written commercial/redistribution permission with project records; the upstream license still governs unless that permission expressly supersedes it.

## Execution boundaries

- ManimCE and librosa run in a separate FastAPI worker, not in the Node MCP process. Set `PYTHON_WORKER_URL` and `PYTHON_WORKER_TOKEN`; see `worker/README.md`.
- The worker accepts structured Manim templates and base64 audio only. It does not accept arbitrary scripts, shell commands, or remote URLs.
- Blender still requires a separate Blender installation and Blender MCP connection.
- Remotion consumes the Manim MP4/timing JSON; final MP4 export remains available through `render_video` (InstaBox, local, or Lambda).
- Third-party fonts, music, footage, models, photographs, maps, trademarks and character designs retain their original terms.
