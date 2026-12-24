---
name: manim-math
description: Create precise mathematical explanations, proofs, geometry, calculus, and 3Blue1Brown-inspired visual intuition using ManimCE or Remotion fallback.
---

# Mathematical animation with Manim

Use for proofs, calculus, algebra, geometry, linear algebra, probability, physics derivations, and 3Blue1Brown-inspired explanatory visuals. Aim for the pedagogical method—visual intuition, staged derivation, precise diagrams—not a frame-for-frame copy of a specific video.

## Preferred engine
Use Manim Community Edition (ManimCE) as the default maintained Python engine: https://github.com/ManimCommunity/manim . It is MIT-licensed. The original 3b1b/manim / ManimGL project is a separate implementation; do not mix its installation instructions with ManimCE.

## Workflow
1. Translate the topic into one central question and a sequence of small mathematical claims. Verify each equation and assumption.
2. Design a visual metaphor (number line, area, vectors, transformations, particles, graph, geometric construction) before writing code.
3. Use one Manim Scene per chapter or conceptual unit. Keep labels, equations, and coordinate systems stable while transforming them.
4. Prefer Transform, ReplacementTransform, Create, Write, FadeIn/FadeOut, ValueTracker, always_redraw, axes, and vector/geometric objects where they clarify the idea.
5. Use camera framing and pacing to direct attention; leave enough time to read equations.
6. Render at preview quality first, inspect labels and formula clipping, then render final quality.

## External execution
Call `submit_engine_job` with `engine=manim` for the supported fixed templates (`title_card`, `equation`, and `number_line`), poll `get_engine_job_status`, and retrieve the MP4 with `get_engine_job_output`. The worker does not accept arbitrary Python source. For complex scenes, author the animation natively in Remotion or use a separately trusted Manim environment.

## Delivery
Return the MP4 path or URL from the external renderer, plus the source scene. For a Remotion-native fallback, place each conceptual section in a Sequence and keep all animation frame-driven.
