export type DevSignalPillar = "BUILD" | "EXPLORE" | "AUTOMATE" | "LEARN";

export type DevSignalPolarity = "dark" | "light";

export const DEV_SIGNAL = {
  brand: {
    name: "Dev Signal",
    wordmarkLeft: "DEV",
    wordmarkRight: "SIGNAL",
    handle: "@DevSignal_yt",
    logoAsset: "assets/dev-signal-logo.jpg",
    tagline: "Open Source. Real Tools. Better Builders.",
    seriesLongform: "DEV SIGNAL",
    seriesShorts: "DEV SIGNAL · TOOL OF THE DAY",
    hashtags: ["#DevSignal", "#GitHub", "#OpenSource"] as const,
  },
  colors: {
    // Core Brand Kit
    signalBlue: "#38BDF8",
    signalBlueDeep: "#0284C7",
    signalBlueGlow: "rgba(56, 189, 248, 0.38)",
    midnight: "#111827",
    abyss: "#0B1120",
    slateSurface: "#1E293B",
    white: "#F8FAFC",
    slate: "#94A3B8",
    slateDim: "#475569",
    // Secondary Semantic Accent (from Brand Kit LEARN pill + rocket flame + Shorts swoosh)
    signalAmber: "#F59E0B",
    signalAmberLight: "#FBBF24",
    signalAmberGlow: "rgba(245, 158, 11, 0.35)",
    signalAmberInk: "#B45309",
    // Micro-status only
    signalMint: "#34D399",
    signalCoral: "#FB7185",
    // Frost-Slate Light Contrast Polarity (Agendas, Licenses, Benchmarks)
    frostCanvas: "#F1F5F9",
    frostCard: "#FFFFFF",
    frostBorder: "#CBD5E1",
    frostGridLine: "rgba(148, 163, 184, 0.28)",
    frostInk: "#0F172A",
    frostMuted: "#64748B",
  },
  pills: {
    BUILD: { bg: "#38BDF8", fg: "#0B1120", border: "transparent" },
    EXPLORE: { bg: "#1E293B", fg: "#F8FAFC", border: "#475569" },
    AUTOMATE: { bg: "#1E293B", fg: "#F8FAFC", border: "#475569" },
    LEARN: { bg: "#F59E0B", fg: "#0B1120", border: "transparent" },
  } satisfies Record<DevSignalPillar, { bg: string; fg: string; border: string }>,
  typography: {
    display: "'Montserrat', 'Inter', 'Segoe UI', system-ui, -apple-system, sans-serif",
    mono: "'JetBrains Mono', 'IBM Plex Mono', 'SFMono-Regular', ui-monospace, monospace",
  },
  motion: {
    fps: 30,
    springCrisp: { damping: 18, stiffness: 140, mass: 0.9 },
    springPop: { damping: 14, stiffness: 190, mass: 0.8 },
    springGentle: { damping: 22, stiffness: 90, mass: 1 },
    gridModulePx: 48,
    slashAngleDeg: -32,
  },
  chrome: {
    radiusCard: 20,
    radiusWindow: 18,
    radiusPill: 999,
    macDots: ["#FF5F56", "#FFBD2E", "#27C93F"] as const,
  },
  formats: {
    longform: { width: 1920, height: 1080, fps: 30 },
    shorts: { width: 1080, height: 1920, fps: 30 },
  },
} as const;

export const DEV_SIGNAL_STYLE_RECIPES = {
  chapterSlam: ["video-shotcraft-motion", "swiss-motion", "librosa-beat-sync"],
  licenseSpotlight: ["visual-investigation", "caption-news"],
  roadmapAgenda: ["living-screencast", "video-shotcraft-motion"],
  architectureFlow: ["dark-keynote", "circuit-board", "react-three-rapier-physics"],
  heroSonarReveal: ["dark-documentary", "glass-product", "video-shotcraft-motion"],
  benchmarkFlip: ["swiss-motion", "dataviz", "manim-math"],
  shortsHook: ["caption-news", "video-shotcraft-motion"],
  shortsCta: ["video-shotcraft-motion", "pixelfx-pixel-art"],
} as const;

export function seededRand(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}
