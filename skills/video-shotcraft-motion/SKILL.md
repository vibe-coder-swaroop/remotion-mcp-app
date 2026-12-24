---
name: video-shotcraft-motion
description: Create polished product promos and motion graphics using reusable shot recipes, parallax, kinetic type, beat sync, and sound design.
---

# Professional motion graphics and shot recipes

Use for product promos, app demos, SaaS launches, cinematic explainers, title sequences, and polished motion-design systems.

## Reference
Video ShotCraft provides a large library of shot recipe cards and Remotion demos: https://github.com/Vincentwei1021/video-shotcraft . Its repository is Apache-2.0. This integration guide is original; do not assume its full shot library is bundled in this MCP.

## Workflow
1. Extract the product's strongest proof points and audience. Prefer real screenshots, real copy, and supplied brand assets over invented interface content.
2. Build a shot list with a clear job for each shot: establish, reveal, demonstrate, prove, compare, or close.
3. Select a coherent motion vocabulary: camera push/pull, parallax, masked reveals, card stacks, device frames, kinetic type, product close-ups, and controlled transitions.
4. Implement each shot as a reusable component driven by normalized progress t from 0 to 1. Avoid wall-clock time and CSS transitions.
5. Use 2.5D camera moves only when layers have enough depth separation. Add shadows and motion blur sparingly.
6. Analyze supplied music when possible; place cuts on strong beats and phrase boundaries. Add restrained sound effects to support physical actions.
7. Render and inspect every shot boundary, text crop, device screen, and final CTA.

## Remotion architecture
Create a scene component per shot, compose with Sequence or TransitionSeries, and centralize brand tokens (colors, type scale, corner radii, shadows, spacing). Use interpolate/spring with explicit frame ranges. Keep screenshots as image assets or externally accessible URLs and never fabricate product UI.

## Upstream reuse
If the agent chooses to reuse Video ShotCraft code or shot cards, fetch the exact upstream file, preserve its Apache-2.0 NOTICE and attribution requirements, and check its dependencies before importing it. Otherwise use this guide to author original shot recipes.
