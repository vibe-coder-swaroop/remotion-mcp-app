---
name: film-styles
description: Search the Lemo-Opuscar 99-style catalog, load a guide, create original Remotion scenes, and render MP4.
---

# Film direction and Lemo-Opuscar 99-style library

1. Search with `list_film_styles` (query, category, pagination).
2. Load the selected style with `get_film_style`; use its complete STYLE.md as the creative brief.
3. Build a 5–10 beat storyboard and implement the visual language as original, deterministic Remotion components.
4. Use only user-provided or appropriately licensed media; upstream demo films/assets are not bundled.
5. Render the composition using `render_video` (local or AWS Lambda).

The 99 upstream guides are bundled under `third_party/lemo-opuscar/styles/` and remain CC BY-NC 4.0. Credit “Lemo-Opuscar by Lemomo (LemoLab)” with links to the upstream repository and license, and state if modified. Third-party fonts, music, footage, models, marks, characters, and data retain their own terms. See `third_party/lemo-opuscar/LICENSE` and `THIRD_PARTY_INTEGRATIONS.md`.
