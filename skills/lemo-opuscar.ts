import { LEMO_OPUSCAR_STYLES, type LemoOpuscarStyle } from "./lemo-opuscar-catalog.js";
import { LEMO_OPUSCAR_GUIDES } from "./lemo-opuscar-guides.js";

export const LEMO_OPUSCAR_SKILL = "# Lemo-Opuscar: 99 code-made film styles\n\nUse list_film_styles to browse the complete 99-style upstream catalog. Call get_film_style for the selected style before authoring the Remotion composition. Then pass the selected slug in create_video.styleId with the complete source files; this validates the selection and records the style in the project response.\n\nThe selected STYLE.md is bundled verbatim from Lemo-Opuscar and remains CC BY-NC 4.0. Preserve attribution and the license notice when redistributing copies. Third-party fonts, music, footage, models, names, marks and assets retain their own terms.\n\nUse the guide as a production brief and implement the look with original Remotion components, frame-driven animation, and user-provided/licensed media. Existing render_video exports the resulting composition.\n\nUpstream: https://github.com/lemomo-ai/lemo-opuscar\nCredit: Lemo-Opuscar by Lemomo (LemoLab); identify CC BY-NC 4.0 for docs and state if modified.";

export function searchLemoOpuscarStyles(args: { query?: string; category?: string; page: number; pageSize: number }) {
  const q = args.query?.trim().toLocaleLowerCase();
  const category = args.category?.trim().toLocaleLowerCase();
  const filtered = LEMO_OPUSCAR_STYLES.filter((style) => {
    const haystack = [style.slug, style.en, style.cn, style.cat_en, style.film, style.line, ...(style.aka ?? []), ...style.uses].join(" ").toLocaleLowerCase();
    return (!q || haystack.includes(q)) && (!category || style.cat_en.toLocaleLowerCase() === category || style.cat_en.toLocaleLowerCase().includes(category));
  });
  const start = (args.page - 1) * args.pageSize;
  return { total: filtered.length, page: args.page, pageSize: args.pageSize, styles: filtered.slice(start, start + args.pageSize).map(toPublicStyle) };
}
function toPublicStyle(style: LemoOpuscarStyle) {
  return { id: style.slug, number: style.num, name: style.en, nameZh: style.cn, category: style.cat_en, demoFilm: style.film, summary: style.line, useCases: style.uses, suggestedDurationSeconds: style.dur, aliases: style.aka ?? [], guideUrl: `https://github.com/lemomo-ai/lemo-opuscar/blob/main/styles/${style.slug}/STYLE.md` };
}
export function getLemoOpuscarStyle(styleId: string) {
  const key = styleId.trim().toLocaleLowerCase();
  const style = LEMO_OPUSCAR_STYLES.find((item) => item.slug === key || item.en.toLocaleLowerCase() === key || item.cn === key || (item.aka ?? []).some((alias) => alias.toLocaleLowerCase() === key));
  if (!style) return null;
  const guideMarkdown = LEMO_OPUSCAR_GUIDES[style.slug];
  if (!guideMarkdown) throw new Error(`Bundled guide missing for ${style.slug}`);
  return { ...toPublicStyle(style), guideMarkdown, attribution: "Lemo-Opuscar by Lemomo (LemoLab) — https://github.com/lemomo-ai/lemo-opuscar", documentationLicense: "CC BY-NC 4.0", creditInstruction: "Credit Lemo-Opuscar by Lemomo (LemoLab), link the upstream repository and CC BY-NC 4.0, and state if modified. Third-party materials keep their own terms." };
}
