---
name: pixelfx-pixel-art
description: Create pixel-art VFX, sprite animation, game effects, palette systems, and sprite sheets.
---

# Pixel-art effects and sprite animation

Use for pixel-art VFX, game UI, pickups, projectiles, magic, explosions, weather, impacts, creatures, sprite sheets, and retro game transitions.

## Reference library
PixelFx provides a catalog of 244 code-driven pixel effects and a skill-oriented draft/render/inspect/refine workflow: https://github.com/BigTwoFly/PixelFx . The upstream repository is MIT-licensed. This MCP does not vendor its source; use the upstream project when the connected coding environment can access it.

## Workflow
1. Choose a pixel grid (commonly 8, 16, 24, or 32 pixels per logical tile) and a fixed palette.
2. Define the effect's lifecycle: anticipation, launch, travel, contact, burst, dissipate, recovery. For character effects, animate the actor and target reaction as well as the particle effect.
3. Keep pixel edges crisp: use nearest-neighbor scaling, integer scale factors, no sub-pixel blur, and deliberate dithering.
4. Use layered buffers for base color, highlights, and additive glow. Keep alpha/transparency explicit.
5. Build frames deterministically from frame index or normalized progress t. Use seeded randomness for particles.
6. Inspect the sprite at native size and at final video scale; fix silhouette readability and timing before adding detail.

## Remotion route
Implement small effects with Canvas or SVG inside a Remotion component. Render each frame from useCurrentFrame, or use a sprite sheet with nearest-neighbor scaling. For a larger effect catalog, load PixelFx in the agent's own workspace and adapt the selected effect into a reusable component; do not assume the hosted MCP has cloned the external repo.

## Export
Keep sprite sheet dimensions, frame count, frame duration, pivot point, and palette documented. For video, composite the sprite animation over the scene and use frame-accurate timing.
