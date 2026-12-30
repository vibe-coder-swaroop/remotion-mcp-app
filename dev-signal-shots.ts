// Picks how each scene of a "mix" video looks, so no two videos (or neighbouring scenes) come out the same.
// The pieces themselves live in templates/dev-signal/mix*.tsx; how to choose them is in skills/dev-signal-director.
import { z } from "zod";

export const SHOT_OPTIONS = {
  opener: ["none", "headline-slam", "host", "big-stat", "crossed", "terminal", "quote-type"],
  frame: ["card", "full", "tilt", "magnify", "lift"],
  cut: ["circle", "slash", "whip", "zoom", "glitch", "blinds", "flash"],
  look: ["slash", "frost", "keynote", "crt", "blueprint", "halftone", "spotlight"],
  caption: ["pop", "bubble", "slam", "underline"],
  host: ["left", "right", "none"],
} as const;

type Axis = keyof typeof SHOT_OPTIONS;
export type Shot = { [K in Axis]: (typeof SHOT_OPTIONS)[K][number] };

export const shotSchema = z.object({
  opener: z.enum(SHOT_OPTIONS.opener).optional().describe("First moment of the scene, before the page"),
  frame: z.enum(SHOT_OPTIONS.frame).optional().describe("How the real page is shown (magnify and lift need proof)"),
  cut: z.enum(SHOT_OPTIONS.cut).optional().describe("Transition into this scene"),
  look: z.enum(SHOT_OPTIONS.look).optional().describe("Background world"),
  caption: z.enum(SHOT_OPTIONS.caption).optional().describe("Caption style (bubble needs the host)"),
  host: z.enum(SHOT_OPTIONS.host).optional().describe("Where the Pulse-Bot mascot stands, or none"),
}).strict();

type SceneLike = {
  script: string;
  proof?: { quote: string; stat?: string; crossed?: string[] };
  shot?: Partial<Shot>;
};

const COMMAND = /^(brew|npm|npx|pnpm|yarn|pip|uv|cargo|go|docker|git|curl|apt|winget) /;

// Why this scene cannot use an option, or undefined if it can.
function missing(value: string, scene: SceneLike): string | undefined {
  const proof = scene.proof;
  if (value === "big-stat" && !proof?.stat) return "proof.stat";
  if (value === "crossed" && !proof?.crossed?.length) return "proof.crossed";
  if (value === "terminal" && !(proof && COMMAND.test(proof.quote))) return "a proof.quote that is a shell command";
  if (["quote-type", "magnify", "lift"].includes(value) && !proof) return "proof";
  return undefined;
}

function random(seed: string): () => number {
  let a = 2166136261;
  for (let i = 0; i < seed.length; i++) a = Math.imul(a ^ seed.charCodeAt(i), 16777619);
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function planShots(input: { title: string; variation?: number; scenes: SceneLike[] }): Shot[] {
  const next = random([input.title, input.variation ?? 0, ...input.scenes.map((s) => s.script)].join("|"));
  const used = new Map<string, number>();
  const count = (key: string) => used.get(key) ?? 0;
  const plan: Shot[] = [];

  input.scenes.forEach((scene, i) => {
    const asked: Partial<Shot> = scene.shot ?? {};
    for (const [axis, value] of Object.entries(asked)) {
      const need = value ? missing(value, scene) : undefined;
      if (need) throw new Error(`Scene ${i + 1}: ${axis} "${value}" needs ${need}.`);
    }
    if (asked.caption === "bubble" && asked.host === "none") throw new Error(`Scene ${i + 1}: caption "bubble" needs the host.`);

    const choose = <K extends Axis>(axis: K, allowed: (value: Shot[K]) => boolean = () => true): Shot[K] => {
      let value = asked[axis] as Shot[K] | undefined;
      if (!value) {
        const fits = (SHOT_OPTIONS[axis] as unknown as readonly Shot[K][]).filter((v) => !missing(v, scene) && allowed(v));
        const fresh = fits.filter((v) => v !== plan[i - 1]?.[axis]);
        const pool = fresh.length ? fresh : fits;
        const least = Math.min(...pool.map((v) => count(`${axis}:${v}`)));
        const best = pool.filter((v) => count(`${axis}:${v}`) === least);
        value = best[Math.floor(next() * best.length)];
      }
      used.set(`${axis}:${value}`, count(`${axis}:${value}`) + 1);
      return value;
    };

    // The first scene is the hook, so it never opens straight on a page.
    const opener = choose("opener", (v) => i > 0 || v !== "none");
    const host = choose("host", (v) => (asked.caption !== "bubble" && opener !== "host") || v !== "none");
    plan.push({
      opener,
      host,
      frame: choose("frame"),
      cut: choose("cut"),
      look: choose("look"),
      caption: choose("caption", (v) => host !== "none" || v !== "bubble"),
    });
  });

  // The mascot is the channel's face, so every video shows it at least once.
  if (plan.every((s) => s.host === "none")) {
    const last = plan.length - 1;
    if (!input.scenes[last].shot?.host) plan[last].host = "left";
  }
  return plan;
}
