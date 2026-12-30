import { FILM_STYLES_SKILL } from "./film-styles.js";
import { MANIM_MATH_SKILL } from "./manim-math.js";
import { PIXELFX_SKILL } from "./pixelfx-pixel-art.js";
import { LIBROSA_SKILL } from "./librosa-beat-sync.js";
import { SHOTCRAFT_SKILL } from "./video-shotcraft-motion.js";
import { BLENDER_MCP_SKILL } from "./blender-3d.js";
import { RAPIER_PHYSICS_SKILL } from "./react-three-rapier-physics.js";
import { LEMO_OPUSCAR_SKILL } from "./lemo-opuscar.js";
import { DEV_SIGNAL_SKILL } from "./dev-signal.js";
import { DEV_SIGNAL_DIRECTOR_SKILL } from "./dev-signal-director.js";

export const VIDEO_SKILL_IDS = [
  "film-styles",
  "manim-math",
  "pixelfx-pixel-art",
  "librosa-beat-sync",
  "video-shotcraft-motion",
  "blender-3d",
  "react-three-rapier-physics",
  "lemo-opuscar",
  "dev-signal",
  "dev-signal-director",
] as const;

export type VideoSkillId = (typeof VIDEO_SKILL_IDS)[number];

export const VIDEO_SKILL_CATALOG = [
  { id: "film-styles", name: "Film direction and visual styles", summary: "Cinematic storytelling, 99-style exploration, documentary, illustration, game, data, and 3D looks.", execution: "Remotion-native; 99 upstream style guides are bundled under CC BY-NC 4.0." },
  { id: "manim-math", name: "Manim mathematical animation", summary: "Proofs, equations, geometry, calculus, and visual mathematical explanations.", execution: "External ManimCE worker or Remotion-native fallback." },
  { id: "pixelfx-pixel-art", name: "PixelFx pixel-art effects", summary: "Pixel VFX, sprite animation, game effects, palette control, and sprite sheets.", execution: "Original deterministic SVG/Canvas Remotion template; upstream PixelFX remains separately licensed." },
  { id: "librosa-beat-sync", name: "Librosa beat-synchronized editing", summary: "Tempo, beat/onset timestamps, phrase-aware cuts, and frame-accurate music sync.", execution: "External Python/librosa worker; Remotion consumes timing JSON." },
  { id: "video-shotcraft-motion", name: "Video ShotCraft motion graphics", summary: "Professional product promos, shot recipes, parallax, kinetic type, and sound design.", execution: "Original reusable Remotion promo template and shot workflow; upstream Apache-2.0 library remains separately attributed." },
  { id: "blender-3d", name: "Blender 3D animation", summary: "Procedural modeling, materials, rigging, lighting, camera work, and offline rendering.", execution: "Separate Blender MCP connection required; GPL-3.0 implementation remains external." },
  { id: "react-three-rapier-physics", name: "React Three Rapier physics", summary: "Three.js scenes, rigid bodies, colliders, joints, collisions, and deterministic physics shots.", execution: "Installed React Three Fiber/Rapier runtime with starter scene; bake transforms when deterministic seeking is required." },
  { id: "lemo-opuscar", name: "Lemo-Opuscar 99-style library", summary: "Search and load all 99 style guides, then implement them as original Remotion compositions.", execution: "Bundled CC BY-NC 4.0 guides; render through the existing Remotion renderer." },
  { id: "dev-signal", name: "Dev Signal channel style kit", summary: "Dual-polarity Midnight/Frost-Slate YouTube channel system, Pulse-Bot mascot, sonar reveals, license spotlights, and 16:9 / 9:16 templates.", execution: "Original Remotion-native kit; call get_dev_signal_kit to load ready-to-compile virtual files." },
  { id: "dev-signal-director", name: "Dev Signal director", summary: "How to combine openers, page shots, cuts, looks, captions and the mascot so each video looks different.", execution: "Read before create_dev_signal_video with style mix." },
] as const;

export const VIDEO_SKILLS: Record<VideoSkillId, string> = {
  "film-styles": FILM_STYLES_SKILL,
  "manim-math": MANIM_MATH_SKILL,
  "pixelfx-pixel-art": PIXELFX_SKILL,
  "librosa-beat-sync": LIBROSA_SKILL,
  "video-shotcraft-motion": SHOTCRAFT_SKILL,
  "blender-3d": BLENDER_MCP_SKILL,
  "react-three-rapier-physics": RAPIER_PHYSICS_SKILL,
  "lemo-opuscar": LEMO_OPUSCAR_SKILL,
  "dev-signal": DEV_SIGNAL_SKILL,
  "dev-signal-director": DEV_SIGNAL_DIRECTOR_SKILL,
};
