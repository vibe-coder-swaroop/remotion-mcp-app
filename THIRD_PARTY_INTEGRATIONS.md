# Third-party integration and licensing notes

This repository is MIT-licensed. The following projects are referenced by original skill guides; their source code and prompt libraries are not copied into this repository unless a future change explicitly documents that reuse.

| Project | Upstream | License / boundary | Integration approach |
|---|---|---|---|
| Lemo-Opuscar | https://github.com/lemomo-ai/lemo-opuscar | Code is MIT; from v2.0.0, style guides and prompts are CC BY-NC 4.0; demo films/assets have separate terms. | Link to the style gallery and use original high-level style directions. Do not redistribute the restricted prompts or style-guide text from this MIT repository. |
| Manim Community | https://github.com/ManimCommunity/manim | MIT | Optional external Python renderer; no Manim runtime is installed in the hosted Node process. |
| PixelFx | https://github.com/BigTwoFly/PixelFx | MIT | Original skill guide plus Canvas/SVG fallback; upstream library can be used in a separate agent workspace. |
| librosa | https://github.com/librosa/librosa | ISC | Optional Python audio-analysis worker; return beat/onset timestamps to Remotion as JSON. |
| Video ShotCraft | https://github.com/Vincentwei1021/video-shotcraft | Apache-2.0 | Original Remotion shot guidance. If upstream code is later copied, preserve its LICENSE and NOTICE requirements. |
| MCP for Blender | https://github.com/ahujasid/mcp-for-blender | GPL-3.0 | Keep as a separately installed MCP server. Do not combine its implementation with this MIT codebase. |
| React Three Rapier | https://github.com/pmndrs/react-three-rapier | MIT | Install as a compatible React Three Fiber dependency for in-project 3D/physics compositions. |

## Execution boundaries

- Remotion and React Three Fiber/Rapier are available to compositions compiled by this server. WebGL availability and software-rendering performance still depend on the deployment host.
- Manim and librosa require a Python worker or a client-side execution tool. If none is connected, use the documented Remotion-native fallback and do not claim the external engine ran.
- Blender requires a separate Blender installation and Blender MCP connection. The hosted MCP cannot access a user's local Blender process by itself.
- PixelFx and Video ShotCraft are external reference libraries; the skill guides do not claim that their entire upstream catalogs have been vendored.
- Lemo-Opuscar's restricted style prompts are not bundled. Users should review upstream license terms before redistributing or commercially reusing its documentation.

Always check the upstream license at the exact version being reused, include required notices, and record asset/font/music/model credits in the delivered film.
