---
name: blender-3d
description: Use a separate Blender MCP connection for procedural modeling, materials, rigging, lighting, animation, and 3D rendering.
---

# Blender 3D animation through an external MCP

Use for complex modeling, procedural geometry, rigging, materials, lighting, camera animation, simulations, and offline 3D rendering.

## Integration boundary
The reference project is MCP for Blender: https://github.com/ahujasid/mcp-for-blender . It is GPL-3.0 and runs alongside a local Blender installation. Keep it as a separate MCP server; do not copy its GPL implementation into this MIT server. The hosted Remotion MCP cannot see a user's local Blender process unless the connected AI client separately exposes Blender MCP tools.

## Workflow when Blender tools are available
1. Inspect the current scene and Blender/add-on status before modifying anything.
2. Create a scene plan: subject, scale, camera, lighting, materials, animation range, render engine, and output resolution.
3. Build geometry and materials procedurally where possible; use licensed assets and record credits.
4. Animate with explicit keyframes and frame ranges. Use constraints/rigs for articulated motion and physics only when it improves the story.
5. Render a low-sample preview and inspect multiple angles plus the camera view. Correct scale, clipping, lighting, and composition.
6. Render the final scene as an image sequence or video. Composite titles, 2D graphics, narration, and final edit in Remotion.

## Fallback
If Blender MCP tools are not connected, do not pretend to control Blender. Use React Three Fiber/Three.js for lightweight 3D scenes, or create a Blender Python script for the user to run in their own Blender environment.

## Security
Treat downloaded models, textures, scripts, and external assets as untrusted. Prefer official asset sources, review licenses, and never run arbitrary Blender Python from an unknown source without inspection.
