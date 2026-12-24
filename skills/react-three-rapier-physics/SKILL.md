---
name: react-three-rapier-physics
description: Create Three.js and React Three Fiber scenes with rigid bodies, colliders, joints, collisions, and physics-driven animation.
---

# Real-time 3D and physics with React Three Rapier

Use for rigid-body dynamics, collisions, falling objects, bouncing, joints, ropes, chains, mechanical motion, and interactive 3D scenes rendered as video.

## Runtime
This MCP includes compatible Three.js, React Three Fiber, Drei, and React Three Rapier dependencies. React Three Rapier v2 targets React 19 and React Three Fiber v9. API reference: https://github.com/pmndrs/react-three-rapier .

## Workflow
1. Decide whether physics is essential. For simple motion, prefer deterministic analytical trajectories; use a physics simulation for collisions, constraints, and emergent motion.
2. Create a Canvas scene with explicit camera, lights, materials, and a Physics root wrapped in Suspense.
3. Use RigidBody for dynamic objects and fixed colliders for floors/walls. Choose simple cuboid/ball colliders where possible; mesh colliders cost more.
4. Set a fixed timestep and disable variable-step simulation for reproducibility. Avoid updateLoop='independent' for final frame-by-frame renders.
5. Drive the simulation from the Remotion frame timeline. For arbitrary seeking, reset and replay from frame zero or pre-bake/cache states; do not assume a live requestAnimationFrame simulation is seek-deterministic.
6. Keep collision callbacks side-effect-free or deterministic. Seed any random forces and particle effects.
7. Render low resolution first; inspect collision contacts, jitter, tunneling, object scale, and camera framing.

## Performance
Use a small number of rigid bodies, simple colliders, bounded world dimensions, and explicit solver settings. Avoid thousands of dynamic bodies. Prefer static meshes for environment geometry.

## Remotion integration
Keep the 3D scene inside a Remotion composition and ensure its visual state can be reconstructed from the current frame. If the physics engine cannot guarantee deterministic seeking in the current render environment, precompute the simulation and replay recorded transforms frame-by-frame.
