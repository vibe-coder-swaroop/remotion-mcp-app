---
name: film-styles
description: Create cinematic films, documentary edits, illustration-led explainers, game looks, data films, and explore Lemo-Opuscar style families.
---

# Film direction and 99-style visual exploration

Use this skill when the user asks for a cinematic short, documentary, explainer, music video, game-like sequence, illustration-led film, or a named visual style.

## Workflow
1. Identify the subject, audience, duration, aspect ratio, language, delivery format, and whether narration/music/assets were supplied. Ask only for details that materially change the result.
2. Propose two or three visual directions based on the subject. Prefer a clear visual system over a pile of unrelated effects.
3. Build a 5–10 beat storyboard. Each beat needs a purpose, visual, camera/motion direction, transition, and approximate frame range.
4. Create the film with Remotion: frame-driven animation, reusable scenes, controlled typography, deliberate pacing, and consistent color/material rules.
5. Add narration and sound only when appropriate. Synchronize cuts to meaningful beats, not every beat.
6. Render a preview, inspect the opening, middle, ending, and transitions, then refine.

## Style families
Explore documentary montage, newsreel, watercolor/ink illustration, chalkboard and whiteboard explanation, kinetic typography, printmaking, paper craft, pixel-game visuals, CRT/VHS, neon/light trails, data maps, miniature/isometric 3D, and evidence-led visualizations. These are original high-level directions, not reproductions of a particular filmmaker's exact frames.

## Lemo-Opuscar reference
The external Lemo-Opuscar project catalogs 99 styles and provides a gallery and per-style guides: https://github.com/lemomo-ai/lemo-opuscar . Use it as a style-discovery reference when the agent can access the repository. Do not copy its CC BY-NC 4.0 style-guide text or prompts into this MIT project. The upstream project has file-specific licensing: its code and its documentation/assets do not all share the same terms. Read its current LICENSE before redistributing any material.

## Quality checks
- Keep one dominant visual idea per scene.
- Use readable type sizes and sufficient contrast.
- Ensure all animation is deterministic from the current Remotion frame.
- Avoid random values unless seeded.
- Avoid imitating living artists or copying copyrighted reference footage; describe techniques and visual attributes instead.
- Include credits for any third-party footage, fonts, music, models, or images.

## Remotion implementation
Use AbsoluteFill for scene layers, Sequence for scene timing, interpolate/spring for motion, TransitionSeries for transitions, and calculateMetadata only when metadata genuinely depends on props. Keep the final MP4 renderable through the existing render_video tool.
