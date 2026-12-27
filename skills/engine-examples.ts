export const VIDEO_ENGINE_EXAMPLE_IDS = [
  "lemo-opuscar",
  "manim",
  "pixelfx",
  "librosa",
  "shotcraft",
  "blender",
  "rapier",
] as const;

export type VideoEngineExampleId = (typeof VIDEO_ENGINE_EXAMPLE_IDS)[number];

const PIXELFX_TEMPLATE = `import { AbsoluteFill, useCurrentFrame } from "remotion";

const palette = ["#10172a", "#1d3557", "#457b9d", "#a8dadc", "#f1faee", "#ffb703"];
const seeded = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

export default function PixelFxScene() {
  const frame = useCurrentFrame();
  const particles = Array.from({ length: 72 }, (_, i) => {
    const life = ((frame + i * 7) % 48) / 48;
    const angle = seeded(i + 1) * Math.PI * 2;
    const speed = 18 + seeded(i + 90) * 150;
    const x = 960 + Math.cos(angle) * speed * life;
    const y = 540 + Math.sin(angle) * speed * life;
    const size = Math.max(2, Math.round((1 - life) * (4 + seeded(i + 180) * 12)));
    return { x, y, size, color: palette[i % palette.length], opacity: 1 - life };
  });
  return (
    <AbsoluteFill style={{ backgroundColor: "#080d18" }}>
      <svg viewBox="0 0 1920 1080" width="100%" height="100%" shapeRendering="crispEdges">
        <rect width="1920" height="1080" fill="#080d18" />
        {particles.map((p, i) => (
          <rect key={i} x={p.x} y={p.y} width={p.size} height={p.size}
            fill={p.color} opacity={p.opacity} />
        ))}
        <rect x="900" y="480" width="120" height="120" fill="#ffb703" opacity={0.8} />
        <rect x="924" y="504" width="72" height="72" fill="#fb8500" />
      </svg>
    </AbsoluteFill>
  );
}`;

const SHOTCRAFT_TEMPLATE = `import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";

export default function ShotCraftPromo() {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const reveal = spring({ frame, fps, config: { damping: 18, stiffness: 90 } });
  const drift = interpolate(frame, [0, 120], [42, -24], { extrapolateRight: "clamp" });
  const opacity = interpolate(frame, [0, 12, 100, 120], [0, 1, 1, 0.96], { extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ background: "linear-gradient(135deg,#07111f,#142b45)", color: "white", fontFamily: "Arial,sans-serif", overflow: "hidden" }}>
      <div style={{ position: "absolute", inset: 0, opacity: 0.18, backgroundImage: "linear-gradient(rgba(255,255,255,.16) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.16) 1px,transparent 1px)", backgroundSize: "64px 64px" }} />
      <div style={{ position: "absolute", left: 180 + drift, top: 170, width: 720, height: 650, borderRadius: 42, background: "linear-gradient(145deg,#263f5b,#101d31)", border: "1px solid rgba(255,255,255,.2)", boxShadow: "0 50px 120px rgba(0,0,0,.4)", transform: "translateY(" + ((1-reveal)*70) + "px) rotate(-5deg)", opacity }}>
        <div style={{ padding: 42, fontSize: 26, opacity: .7 }}>PRODUCT / 01</div>
        <div style={{ margin: "40px 42px", height: 300, borderRadius: 28, background: "linear-gradient(135deg,#4cc9f0,#4361ee 55%,#7209b7)" }} />
        <div style={{ padding: "0 42px", fontSize: 34, fontWeight: 700 }}>Built for what comes next.</div>
      </div>
      <div style={{ position: "absolute", right: 150, top: 290, width: 650, opacity, transform: "translateX(" + ((1-reveal)*90) + "px)" }}>
        <div style={{ color: "#4cc9f0", letterSpacing: 8, fontSize: 22, fontWeight: 700 }}>INTRODUCING</div>
        <div style={{ fontSize: 92, lineHeight: 1.02, fontWeight: 800, marginTop: 28 }}>Make work<br/>move faster.</div>
        <div style={{ fontSize: 30, lineHeight: 1.5, color: "#b9c9da", marginTop: 36 }}>A focused product story, one clear benefit at a time.</div>
      </div>
    </AbsoluteFill>
  );
}`;

const RAPIER_TEMPLATE = `import { Suspense } from "react";
import { AbsoluteFill } from "remotion";
import { Canvas } from "@react-three/fiber";
import { Physics, RigidBody } from "@react-three/rapier";

function PhysicsObjects() {
  return (
    <Physics timeStep={1 / 60} interpolate={false}>
      <RigidBody type="fixed" colliders="cuboid" position={[0, -1.4, 0]}>
        <mesh receiveShadow position={[0, 0, 0]}>
          <boxGeometry args={[9, 0.4, 4]} />
          <meshStandardMaterial color="#172554" />
        </mesh>
      </RigidBody>
      <RigidBody colliders="ball" position={[-1.5, 3, 0]} restitution={0.72}>
        <mesh castShadow>
          <icosahedronGeometry args={[0.55, 2]} />
          <meshStandardMaterial color="#38bdf8" metalness={0.25} roughness={0.25} />
        </mesh>
      </RigidBody>
      <RigidBody colliders="cuboid" position={[1.1, 4.5, 0]} restitution={0.45}>
        <mesh castShadow>
          <boxGeometry args={[0.85, 0.85, 0.85]} />
          <meshStandardMaterial color="#f97316" />
        </mesh>
      </RigidBody>
    </Physics>
  );
}

export default function RapierPhysicsShot() {
  return (
    <AbsoluteFill style={{ backgroundColor: "#07111f" }}>
      <Canvas shadows camera={{ position: [7, 5, 9], fov: 38 }}>
        <ambientLight intensity={0.6} />
        <directionalLight position={[5, 8, 4]} intensity={2} castShadow />
        <Suspense fallback={null}><PhysicsObjects /></Suspense>
      </Canvas>
    </AbsoluteFill>
  );
}`;

const EXAMPLES: Record<VideoEngineExampleId, Record<string, unknown>> = {
  "lemo-opuscar": {
    name: "Lemo-Opuscar — 99 film styles",
    execution: "Remotion-native composition authored from a selected guide.",
    workflow: ["Call list_film_styles to search all 99 styles.", "Call get_film_style with the selected slug to load the complete guide and attribution.", "Author original Remotion components from the guide; do not copy protected film footage or assets.", "Call create_video with styleId and the complete source files.", "Call render_video with instabox, local, or lambda mode."],
    nextTools: ["list_film_styles", "get_film_style", "create_video", "render_video"],
    licensing: "The bundled STYLE.md guides remain CC BY-NC 4.0. Credit Lemo-Opuscar by Lemomo (LemoLab), link the upstream repository and license, and state modifications."
  },
  manim: {
    name: "Manim Community Edition",
    execution: "External Python worker; sandboxed child process.",
    workflow: ["Call get_engine_capabilities and confirm sandbox.available plus engines.manim.available.", "Call submit_engine_job with engine=manim and a supported sceneType or complete source.", "Poll get_engine_job_status.", "Call get_engine_job_output; use index for multi-scene outputs.", "Use the returned MP4 as a Remotion asset or final deliverable."],
    exampleArguments: { engine: "manim", sceneType: "equation_steps", title: "A visual derivation", steps: ["a^2+b^2=c^2", "c=\\sqrt{a^2+b^2}"], render: { width: 1920, height: 1080, fps: 30, format: "mp4" } },
    nextTools: ["get_engine_capabilities", "submit_engine_job", "get_engine_job_status", "get_engine_job_output", "cancel_engine_job"]
  },
  pixelfx: {
    name: "PixelFX-style pixel-art effects",
    execution: "Original deterministic SVG/Canvas components in Remotion; upstream PixelFX remains a separately licensed submodule.",
    workflow: ["Choose a logical pixel grid and fixed palette.", "Use seeded particles and frame-index-driven animation; avoid Math.random and CSS transitions.", "Compose the effect in the Remotion scene and inspect at native pixel scale.", "Call create_video, then render_video."],
    nextTools: ["create_video", "render_video"],
    sourceTemplate: PIXELFX_TEMPLATE,
    attribution: "The included template is original PixelFX-inspired code, not copied upstream implementation."
  },
  librosa: {
    name: "librosa audio analysis and processing",
    execution: "External Python worker; base64 audio input, no remote URL fetching.",
    workflow: ["Call get_engine_capabilities and confirm engines.librosa.available.", "Read the audio file in the caller environment and encode it as base64 (maximum decoded size 20 MB).", "Call submit_engine_job with engine=librosa, audioBase64, audioFormat, operation, and requested features.", "Poll get_engine_job_status; get_engine_job_output returns analysis JSON or a processed WAV.", "Convert returned seconds to Remotion frames with round(seconds * fps)."],
    exampleArguments: { engine: "librosa", audioFormat: "mp3", operation: "analyze", features: ["rms", "silence", "spectral", "segments"], maxSeconds: 240 },
    nextTools: ["get_engine_capabilities", "submit_engine_job", "get_engine_job_status", "get_engine_job_output", "cancel_engine_job"]
  },
  shotcraft: {
    name: "Video ShotCraft motion graphics",
    execution: "Original reusable Remotion shot components; upstream Apache-2.0 library remains separately attributed.",
    workflow: ["Build a shot list: establish, reveal, demonstrate, prove, compare, close.", "Use real supplied product/UI assets and copy.", "Implement reusable frame-driven shots with explicit transitions and brand tokens.", "Call create_video, inspect shot boundaries, then render_video."],
    nextTools: ["create_video", "render_video"],
    sourceTemplate: SHOTCRAFT_TEMPLATE,
    attribution: "The included promo template is original Remotion code, not copied ShotCraft source."
  },
  blender: {
    name: "Blender MCP",
    execution: "External Blender MCP server and running Blender instance required; this server does not silently emulate Blender.",
    workflow: ["Install and start Blender locally or on a controlled render host.", "Install the upstream Blender MCP add-on and start its MCP server.", "Connect that server separately in the MCP client.", "Use Blender tools to build, preview, and render the scene.", "Import the rendered image sequence/video into Remotion for titles, narration, and final export."],
    nextTools: ["get_video_skill"],
    upstream: "https://github.com/ahujasid/mcp-for-blender",
    license: "GPL-3.0; keep the Blender MCP implementation separate from this MIT Remotion server."
  },
  rapier: {
    name: "React Three Rapier",
    execution: "Installed React Three Fiber/Rapier packages inside Remotion compositions.",
    workflow: ["Use the included RigidBody/Physics example for an initial scene.", "Keep body count and colliders simple; use a fixed timestep.", "For final frame-accurate seeking, pre-bake transforms or reset/replay deterministically from frame zero.", "Call create_video, inspect collision jitter/tunneling, then render_video."],
    nextTools: ["create_video", "render_video"],
    sourceTemplate: RAPIER_TEMPLATE,
    note: "The example is a live physics preview. Remotion final renders must be tested for deterministic seeking; bake transforms when frame seeking is not stable."
  }
};

export function getVideoEngineExampleContent(engine: VideoEngineExampleId) {
  return EXAMPLES[engine];
}
