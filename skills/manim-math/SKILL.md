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
Manim and its Python/LaTeX/FFmpeg requirements are not installed in this hosted MCP process. If the connected agent has a Manim worker or local execution tool, create a self-contained .py scene and render it there. Otherwise, reproduce the mathematical animation natively in Remotion and do not claim Manim was executed. A typical ManimCE command is: manim -pqh scene.py SceneName.

## Delivery
Return the MP4 path or URL from the external renderer, plus the source scene. For a Remotion-native fallback, place each conceptual section in a Sequence and keep all animation frame-driven.
