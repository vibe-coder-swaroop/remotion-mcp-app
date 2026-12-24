# Full upstream source integrations

The complete upstream repositories are pinned as Git submodules in `upstream/`. Clone this repository with:

```bash
git clone --recurse-submodules https://github.com/vibe-coder-swaroop/remotion-mcp-app.git
# or, after a normal clone:
git submodule update --init --recursive
```

| Integration | Upstream | Pinned revision | Upstream license | Runtime role |
|---|---|---|---|---|
| Lemo-Opuscar | https://github.com/lemomo-ai/lemo-opuscar | `439b98af08b04400f8fd8a8dd19cd773c0c96532` | Mixed/custom; inspect its `LICENSE`, `LICENSES/`, and REUSE metadata | Full 99-style catalog, guides, rendering and audio/image helpers |
| Manim Community | https://github.com/ManimCommunity/manim | `71e5b7f16f225f6277b83b108b9f9f76830e83ff` | MIT | Full mathematical animation engine |
| pixelfx | https://github.com/patch-gg/pixelfx | `5294518ce7c72e48b6100a744596e0acf57f2826` | MIT; separately licensed fonts/assets remain excluded | Full pixel effects engine and CLI |
| librosa | https://github.com/librosa/librosa | `052e15f59e858bc32effb31323284a73314eb0c3` | ISC | Full audio/music analysis engine |
| Video ShotCraft | https://github.com/Vincentwei1021/video-shotcraft | `ab34074c46f78e9bce3ea8455203d5c684f136eb` | Apache-2.0 | Full Remotion shot recipes, reusable components, references and tools |
| Blender MCP | https://github.com/ahujasid/mcp-for-blender | `ed60f22a78d1a30e57178622092dcb6bda0fa9e6` | GPL-3.0 | Full external Blender-control MCP server and add-on |
| React Three Rapier | https://github.com/pmndrs/react-three-rapier | `ae5c3fede5ca489fd7eaa8271e9d9c5eabc88e98` | MIT | Full React Three Fiber physics integration |

## Important licensing boundary

These are source references, not a blanket license grant. Each submodule retains its upstream license and notices. Lemo-Opuscar has a mixed license matrix: do not assume all of its media, styles, prompts, fonts, sample films, or assets are covered by MIT. The repository's root license does not override any submodule license. Preserve upstream copyright notices and check asset-specific terms before redistribution or commercial use.

## Build and runtime distinction

Submodules make all upstream source available in a recursive checkout. They do not, by themselves, install or run those engines. Manim and librosa need the Python worker dependencies and native system packages; pixelfx and ShotCraft require their Node/Remotion toolchains; Blender MCP needs a running Blender instance/add-on; React Three Rapier executes inside the React/Remotion composition runtime. The MCP tools must call these runtimes explicitly.
