---
name: dev-signal-styles
description: Dev Signal style direction drawn from every style and engine skill in this repo. Use before writing any Dev Signal video, to pick a direction and moves so it does not look like the last one.
---

# Dev Signal style direction

This is direction, not a template. Write each video's scenes fresh from it.

## Keep in every video
Logo, `@DevSignal_yt`, Signal Blue `#38BDF8`, Signal Amber `#F59E0B`, Pulse-Bot as the face, a voiceover, word-timed captions, real screenshots, and only facts from the source page.

## How to use
1. Pick ONE direction from the topic. It must differ from the last three videos.
2. Open its linked guides, or call `get_film_style` with `styleId`. Take the grammar, not the whole look.
3. Choose a hook, a proof move, two cuts, a caption treatment and an ending from the move library. Borrow at least one move from outside the direction.
4. Write a shot list: one line per scene with layout, camera, cut and what Pulse-Bot does. No two neighbouring scenes share a layout or a cut.
5. Record the video in this form and keep it with the upload notes: `title | direction | hook | ending`.

## Where to run it
- **Fresh scenes (full variety):** write the Remotion code for this video and call `create_video`, then `render_video` and `get_render_status`. `create_video` does not add screenshots or captions for you: supply real screenshots, voiceover and word timings, and check them.
- **Quick publish:** `create_dev_signal_video` handles screenshots and captions, but it draws Signal Stage. A direction can only steer it through `visual` (`layout`, `accent`, `mood`), so those videos look much closer to each other.

## Directions
### 1. Terminal Log
- **Use for:** CLI tools, install commands, build speed
- **Look:** Near-black screen, monospace, one phosphor colour plus Signal Amber
- **Real page:** The real page as evidence after the typed command
- **Motion:** Typing sets the cutting rhythm; the story reads like a log with progress bars
- **Pulse-Bot:** A small cursor-like Pulse-Bot
- **Guides:** [ascii-crt](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/ascii-crt/STYLE.md), [oscilloscope-math](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/oscilloscope-math/STYLE.md)
### 2. Evidence Desk
- **Use for:** Claims to check, 'is it really true?'
- **Look:** Cold desk, documents laid side by side
- **Real page:** Freeze, circle the exact words, magnify them
- **Motion:** White flash on freeze; strike through the wrong words
- **Pulse-Bot:** Investigator who points, never jokes over the proof
- **Guides:** [visual-investigation](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/visual-investigation/STYLE.md), [caption-news](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/caption-news/STYLE.md), [archive-lighttable](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/archive-lighttable/STYLE.md)
### 3. Launch Stage
- **Use for:** A new release or a big feature
- **Look:** Dark gradient, hairline grid, one light sweep
- **Real page:** Screenshot revealed by light
- **Motion:** Everything snaps into one grid on the beat; a sudden freeze before the key number
- **Pulse-Bot:** Appears once, at the end
- **Guides:** [dark-keynote](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/dark-keynote/STYLE.md), [glass-product](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/glass-product/STYLE.md)
- **Engines:** [librosa-beat-sync](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/skills/librosa-beat-sync/SKILL.md)
### 4. Pilot Bot
- **Use for:** How to use a tool, step by step
- **Look:** The interface is the whole world
- **Real page:** Pulse-Bot walks across the real screenshot
- **Motion:** Match cut out of an on-screen element; spotlight freeze on the one badge that matters
- **Pulse-Bot:** The lead character: rides the cursor, hops word to word
- **Guides:** [living-screencast](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/living-screencast/STYLE.md), [desktop-flythrough](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/desktop-flythrough/STYLE.md)
### 5. Grid Rules
- **Use for:** A vs B, rules, limits
- **Look:** Flat paper, strict grid, black plus one signal colour
- **Real page:** The page cropped into one grid module
- **Motion:** Knife-cut to delete, re-flow to rearrange, one element breaks the grid
- **Pulse-Bot:** None, or a single flat icon of the bot
- **Guides:** [swiss-motion](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/swiss-motion/STYLE.md), [bauhaus-shapes](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/bauhaus-shapes/STYLE.md), [pictogram-motion](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/pictogram-motion/STYLE.md)
### 6. Drafting Table
- **Use for:** How something works inside
- **Look:** Blueprint or warm white with black line art
- **Real page:** Real README diagram or code, annotated
- **Motion:** Parts draw in drafting order, then lift apart
- **Pulse-Bot:** Small figure used for scale
- **Guides:** [blueprint](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/blueprint/STYLE.md), [teardown](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/teardown/STYLE.md), [precise-mechanism](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/precise-mechanism/STYLE.md), [assembly-line-diagram](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/assembly-line-diagram/STYLE.md), [instruction-manual](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/instruction-manual/STYLE.md)
- **Engines:** [manim-math](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/skills/manim-math/SKILL.md)
### 7. Signal Path
- **Use for:** Pipelines, architecture, data flow
- **Look:** Board or map with routes
- **Real page:** The repo's file or architecture section as the legend
- **Motion:** A pulse travels the route; zoom from board into module
- **Pulse-Bot:** Rides the pulse
- **Guides:** [circuit-board](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/circuit-board/STYLE.md), [transit-map](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/transit-map/STYLE.md), [flow-field](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/flow-field/STYLE.md)
### 8. Case File
- **Use for:** Catches, licence fine print, security
- **Look:** Cream case paper or scanner view
- **Real page:** The risky line boxed, zoomed and stamped
- **Motion:** Stamp slam for the verdict; redaction bars lift one by one
- **Pulse-Bot:** Holds the stamp
- **Guides:** [halftone-dossier](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/halftone-dossier/STYLE.md), [security-xray](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/security-xray/STYLE.md)
### 9. Benchmark Desk
- **Use for:** Numbers, benchmarks, sizes
- **Look:** Chart or sheet fills the frame
- **Real page:** Screenshot of the benchmark table first, then redraw its own numbers
- **Motion:** Bars drawn or stacked to scale; a timer when the claim is about time
- **Pulse-Bot:** Reacts only when the result lands
- **Guides:** [dataviz](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/dataviz/STYLE.md), [data-physical](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/data-physical/STYLE.md), [spreadsheet](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/spreadsheet/STYLE.md), [countdown](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/countdown/STYLE.md)
- **Engines:** [manim-math](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/skills/manim-math/SKILL.md)
### 10. Whiteboard Lab
- **Use for:** Explaining one concept (GPU memory, KV cache)
- **Look:** Board or dot-grid paper
- **Real page:** The formula or code from the source, then drawn out
- **Motion:** Stroke-by-stroke writing; one marker colour means one thing
- **Pulse-Bot:** Draws or underlines
- **Guides:** [whiteboard](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/whiteboard/STYLE.md), [marker-paper](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/marker-paper/STYLE.md), [sketchnote](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/sketchnote/STYLE.md), [chalkboard](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/chalkboard/STYLE.md)
- **Engines:** [manim-math](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/skills/manim-math/SKILL.md)
### 11. Deep Scan
- **Use for:** Tour of a big codebase
- **Look:** Black until a scan passes
- **Real page:** File tree or README sections lock on one by one
- **Motion:** Scan plane reveals; numbers roll in from noise
- **Pulse-Bot:** A scout drone version of the bot
- **Guides:** [hologram-hud](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/hologram-hud/STYLE.md), [dark-documentary](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/dark-documentary/STYLE.md)
### 12. Arcade
- **Use for:** Quick lists, '3 tools', fun topics
- **Look:** Pixel or candy toy look
- **Real page:** The page inside a game text box or card
- **Motion:** Faster each round; one command word per beat
- **Pulse-Bot:** Player character
- **Guides:** [pixel-rpg](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/pixel-rpg/STYLE.md), [microgame](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/microgame/STYLE.md), [game-show](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/game-show/STYLE.md)
- **Engines:** [pixelfx-pixel-art](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/skills/pixelfx-pixel-art/SKILL.md), [librosa-beat-sync](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/skills/librosa-beat-sync/SKILL.md)

## Move library
**Hook (first 2 seconds)**
- Start on the decisive frozen frame, then rewind — [visual-investigation](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/visual-investigation/STYLE.md)
- Giant record number beside tiny notes — [swiss-motion](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/swiss-motion/STYLE.md)
- Open a case: 'the case of X' with its counts — [halftone-dossier](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/halftone-dossier/STYLE.md)
- Product name appears as a real part of the interface — [living-screencast](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/living-screencast/STYLE.md)
- A sentence breaks into letters that become a picture — [ascii-crt](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/ascii-crt/STYLE.md)
- A dense pile of UI generated faster and faster — [dark-keynote](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/dark-keynote/STYLE.md)

**Showing proof**
- Freeze, circle, magnify — [visual-investigation](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/visual-investigation/STYLE.md)
- Box, zoom, read, stamp the verdict — [security-xray](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/security-xray/STYLE.md)
- Highlight a document row by row with a plain translation — [countdown](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/countdown/STYLE.md)
- Label whose leader line ends exactly on the part — [teardown](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/teardown/STYLE.md)
- Rule boxes colour the ranges they refer to — [spreadsheet](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/spreadsheet/STYLE.md)

**Explaining**
- Object draws itself in drafting order — [blueprint](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/blueprint/STYLE.md)
- A pulse walks each stage of one trace — [circuit-board](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/circuit-board/STYLE.md)
- Apply rules one at a time to one object — [swiss-motion](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/swiss-motion/STYLE.md)
- Lift layers apart and go inside the gap — [teardown](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/teardown/STYLE.md)
- Cells lift and hop to sort or filter — [spreadsheet](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/spreadsheet/STYLE.md)

**Cuts**
- Screen powers off to a dot and back on — [ascii-crt](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/ascii-crt/STYLE.md)
- Figure number struck out and rewritten as the next one — [blueprint](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/blueprint/STYLE.md)
- Plunge into a board nested inside a board — [circuit-board](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/circuit-board/STYLE.md)
- Knife line deletes, the rest re-flows — [swiss-motion](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/swiss-motion/STYLE.md)
- Match cut: the same symbol held while the world changes — [circuit-board](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/circuit-board/STYLE.md)
- Toggle whose effect takes over the whole film — [living-screencast](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/living-screencast/STYLE.md)

**Captions**
- Huge chunks with one keyword — [caption-news](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/caption-news/STYLE.md)
- Mascot hops from word to word — [living-screencast](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/living-screencast/STYLE.md)
- Captions as part of the layout, not a bar — [swiss-motion](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/swiss-motion/STYLE.md)
- Words written stroke by stroke — [whiteboard](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/whiteboard/STYLE.md)

**Ending**
- Put everything away until one element is left — [dark-keynote](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/dark-keynote/STYLE.md)
- Rescan: the same thing with the problem removed — [security-xray](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/security-xray/STYLE.md)
- The verdict stamp — [halftone-dossier](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/halftone-dossier/STYLE.md)
- Merged cell becomes the end card — [spreadsheet](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/spreadsheet/STYLE.md)

## Engine skills
Load with `get_video_skill` (`skillId`); `get_video_engine_example` gives a starting example.

| Skill | Use it when | Source | Runs where |
| --- | --- | --- | --- |
| [video-shotcraft-motion](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/skills/video-shotcraft-motion/SKILL.md) | planning shots, camera pushes, reveals | [Video ShotCraft](https://github.com/Vincentwei1021/video-shotcraft) | Remotion |
| [pixelfx-pixel-art](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/skills/pixelfx-pixel-art/SKILL.md) | pixel bursts, Arcade direction | [PixelFx](https://github.com/BigTwoFly/PixelFx) | Remotion; effects library not bundled |
| [manim-math](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/skills/manim-math/SKILL.md) | formulas, memory and latency math | [ManimCE](https://github.com/ManimCommunity/manim) | `submit_engine_job` (fixed templates) or Remotion |
| [librosa-beat-sync](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/skills/librosa-beat-sync/SKILL.md) | cuts on music beats | [librosa](https://github.com/librosa/librosa) | `submit_engine_job`, if the worker is set up |
| [react-three-rapier-physics](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/skills/react-three-rapier-physics/SKILL.md) | falling or colliding 3D objects, bloat vs lean | [react-three-rapier](https://github.com/pmndrs/react-three-rapier) | Remotion 3D |
| [blender-3d](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/skills/blender-3d/SKILL.md) | heavy 3D | [mcp-for-blender](https://github.com/ahujasid/mcp-for-blender) | needs a separate local Blender connection |
| [film-styles](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/skills/film-styles/SKILL.md) | searching the 99 guides | [Lemo-Opuscar](https://github.com/lemomo-ai/lemo-opuscar) | `list_film_styles`, `get_film_style` |
| [dev-signal](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/skills/dev-signal/SKILL.md) | brand colours, type, mascot, voice rules | this repo | all directions |

## All 99 styles
**Core** = builds a direction. **Guest** = borrow one move now and then. **Skip** = not for this channel.

| # | Style | Verdict | Where or why |
| --- | --- | --- | --- |
| 01 | [caption-news](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/caption-news/STYLE.md) | Core | Evidence Desk |
| 02 | [newsreel](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/newsreel/STYLE.md) | Skip | needs real footage |
| 03 | [countdown](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/countdown/STYLE.md) | Core | Benchmark Desk |
| 04 | [city-symphony](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/city-symphony/STYLE.md) | Skip | needs real footage |
| 05 | [visual-investigation](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/visual-investigation/STYLE.md) | Core | Evidence Desk |
| 06 | [kino-montage](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/kino-montage/STYLE.md) | Skip | needs real footage |
| 07 | [telestrator](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/telestrator/STYLE.md) | Guest | Sports analysis |
| 08 | [news-package](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/news-package/STYLE.md) | Guest | News round-ups |
| 09 | [crayon-book](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/crayon-book/STYLE.md) | Skip | painted or hand-coloured art does not read as a developer channel |
| 10 | [watercolor](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/watercolor/STYLE.md) | Skip | painted or hand-coloured art does not read as a developer channel |
| 11 | [impasto](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/impasto/STYLE.md) | Skip | painted or hand-coloured art does not read as a developer channel |
| 12 | [urban-sketch](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/urban-sketch/STYLE.md) | Skip | painted or hand-coloured art does not read as a developer channel |
| 13 | [colored-pencil](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/colored-pencil/STYLE.md) | Skip | painted or hand-coloured art does not read as a developer channel |
| 14 | [one-line](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/one-line/STYLE.md) | Skip | off-brand for dev topics |
| 15 | [whiteboard](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/whiteboard/STYLE.md) | Core | Whiteboard Lab |
| 16 | [chalkboard](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/chalkboard/STYLE.md) | Core | Whiteboard Lab |
| 17 | [sketchnote](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/sketchnote/STYLE.md) | Core | Whiteboard Lab |
| 18 | [stick-explainer](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/stick-explainer/STYLE.md) | Guest | Science explainers |
| 19 | [ipad-sketch](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/ipad-sketch/STYLE.md) | Skip | off-brand for dev topics |
| 20 | [marker-paper](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/marker-paper/STYLE.md) | Core | Whiteboard Lab |
| 21 | [ink-wash](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/ink-wash/STYLE.md) | Skip | heritage craft look, off-brand |
| 22 | [shadow-puppet](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/shadow-puppet/STYLE.md) | Skip | heritage craft look, off-brand |
| 23 | [ukiyoe](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/ukiyoe/STYLE.md) | Skip | heritage craft look, off-brand |
| 24 | [papercut-red](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/papercut-red/STYLE.md) | Skip | heritage craft look, off-brand |
| 25 | [paper-lantern](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/paper-lantern/STYLE.md) | Skip | heritage craft look, off-brand |
| 26 | [stained-glass](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/stained-glass/STYLE.md) | Skip | heritage craft look, off-brand |
| 27 | [gilded-illumination](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/gilded-illumination/STYLE.md) | Skip | heritage craft look, off-brand |
| 28 | [risograph](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/risograph/STYLE.md) | Guest | Indie brands |
| 29 | [halftone-dossier](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/halftone-dossier/STYLE.md) | Core | Case File |
| 30 | [woodcut](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/woodcut/STYLE.md) | Skip | poster or print look, off-brand |
| 31 | [engraving](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/engraving/STYLE.md) | Skip | poster or print look, off-brand |
| 32 | [silkscreen-poster](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/silkscreen-poster/STYLE.md) | Skip | poster or print look, off-brand |
| 33 | [printed-long-take](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/printed-long-take/STYLE.md) | Skip | poster or print look, off-brand |
| 34 | [pop-art](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/pop-art/STYLE.md) | Guest | Everyday-object explainers |
| 35 | [vintage-collage](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/vintage-collage/STYLE.md) | Guest | The history of an object |
| 36 | [swiss-motion](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/swiss-motion/STYLE.md) | Core | Grid Rules |
| 37 | [spy-titles](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/spy-titles/STYLE.md) | Guest | Title sequences |
| 38 | [art-deco](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/art-deco/STYLE.md) | Skip | off-brand mood |
| 39 | [pictogram-motion](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/pictogram-motion/STYLE.md) | Core | Grid Rules |
| 40 | [bauhaus-shapes](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/bauhaus-shapes/STYLE.md) | Core | Grid Rules |
| 41 | [flat-space-explainer](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/flat-space-explainer/STYLE.md) | Guest | Science explainers |
| 42 | [text-flash-cuts](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/text-flash-cuts/STYLE.md) | Guest | Suspense & drama trailers |
| 43 | [silhouette-rhythm](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/silhouette-rhythm/STYLE.md) | Skip | off-brand mood |
| 44 | [blueprint](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/blueprint/STYLE.md) | Core | Drafting Table |
| 45 | [iso-infographic](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/iso-infographic/STYLE.md) | Guest | Process explainers |
| 46 | [teardown](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/teardown/STYLE.md) | Core | Drafting Table |
| 47 | [hardcore-info](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/hardcore-info/STYLE.md) | Skip | not needed for dev topics |
| 48 | [precise-mechanism](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/precise-mechanism/STYLE.md) | Core | Drafting Table |
| 49 | [instruction-manual](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/instruction-manual/STYLE.md) | Core | Drafting Table |
| 50 | [pen-plotter](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/pen-plotter/STYLE.md) | Guest | Maps and terrain |
| 51 | [assembly-line-diagram](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/assembly-line-diagram/STYLE.md) | Core | Drafting Table |
| 52 | [rubber-hose](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/rubber-hose/STYLE.md) | Skip | cartoon world would compete with Pulse-Bot |
| 53 | [cel-anime-80s](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/cel-anime-80s/STYLE.md) | Skip | cartoon world would compete with Pulse-Bot |
| 54 | [scifi-toon](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/scifi-toon/STYLE.md) | Skip | cartoon world would compete with Pulse-Bot |
| 55 | [midcentury-toon](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/midcentury-toon/STYLE.md) | Skip | cartoon world would compete with Pulse-Bot |
| 56 | [comic-history](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/comic-history/STYLE.md) | Skip | cartoon world would compete with Pulse-Bot |
| 57 | [manga-panels](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/manga-panels/STYLE.md) | Skip | cartoon world would compete with Pulse-Bot |
| 58 | [pixel-rpg](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/pixel-rpg/STYLE.md) | Core | Arcade |
| 59 | [hd-2d](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/hd-2d/STYLE.md) | Skip | game look, off-brand |
| 60 | [microgame](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/microgame/STYLE.md) | Core | Arcade |
| 61 | [game-show](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/game-show/STYLE.md) | Core | Arcade |
| 62 | [ascii-crt](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/ascii-crt/STYLE.md) | Core | Terminal Log |
| 63 | [silent-film](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/silent-film/STYLE.md) | Skip | film or horror mood, off-brand |
| 64 | [backrooms](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/backrooms/STYLE.md) | Skip | film or horror mood, off-brand |
| 65 | [scratch-film](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/scratch-film/STYLE.md) | Skip | film or horror mood, off-brand |
| 66 | [double-exposure](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/double-exposure/STYLE.md) | Skip | film or horror mood, off-brand |
| 67 | [dark-keynote](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/dark-keynote/STYLE.md) | Core | Launch Stage |
| 68 | [living-screencast](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/living-screencast/STYLE.md) | Core | Pilot Bot |
| 69 | [hologram-hud](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/hologram-hud/STYLE.md) | Core | Deep Scan |
| 70 | [desktop-flythrough](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/desktop-flythrough/STYLE.md) | Core | Pilot Bot |
| 71 | [spreadsheet](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/spreadsheet/STYLE.md) | Core | Benchmark Desk |
| 72 | [one-bit-dither](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/one-bit-dither/STYLE.md) | Guest | History told through a chain of media |
| 73 | [circuit-board](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/circuit-board/STYLE.md) | Core | Signal Path |
| 74 | [firefly-pointillism](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/firefly-pointillism/STYLE.md) | Skip | mood piece, not for dev topics |
| 75 | [flow-field](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/flow-field/STYLE.md) | Core | Signal Path |
| 76 | [oscilloscope-math](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/oscilloscope-math/STYLE.md) | Core | Terminal Log |
| 77 | [neon-tubes](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/neon-tubes/STYLE.md) | Guest | Shop openings and mascot stories |
| 78 | [brick-toy](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/brick-toy/STYLE.md) | Skip | needs modelled 3D sets, costly per Short |
| 79 | [paper-popup](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/paper-popup/STYLE.md) | Skip | needs modelled 3D sets, costly per Short |
| 80 | [tilt-shift](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/tilt-shift/STYLE.md) | Skip | needs modelled 3D sets, costly per Short |
| 81 | [lowpoly-island](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/lowpoly-island/STYLE.md) | Guest | Game trailers |
| 82 | [glass-product](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/glass-product/STYLE.md) | Core | Launch Stage |
| 83 | [memphis-diorama](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/memphis-diorama/STYLE.md) | Skip | needs modelled 3D sets, costly per Short |
| 84 | [isometric-picture-book](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/isometric-picture-book/STYLE.md) | Skip | needs modelled 3D sets, costly per Short |
| 85 | [crayon-world](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/crayon-world/STYLE.md) | Skip | needs modelled 3D sets, costly per Short |
| 86 | [satellite-briefing](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/satellite-briefing/STYLE.md) | Skip | needs real imagery we will not have |
| 87 | [briefing-board](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/briefing-board/STYLE.md) | Guest | Engineering |
| 88 | [lidar-survey](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/lidar-survey/STYLE.md) | Skip | needs real imagery we will not have |
| 89 | [microscope](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/microscope/STYLE.md) | Skip | needs real imagery we will not have |
| 90 | [archive-lighttable](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/archive-lighttable/STYLE.md) | Core | Evidence Desk |
| 91 | [security-xray](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/security-xray/STYLE.md) | Core | Case File |
| 92 | [dark-documentary](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/dark-documentary/STYLE.md) | Core | Deep Scan |
| 93 | [thermal-camera](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/thermal-camera/STYLE.md) | Guest | Building and energy inspection |
| 94 | [dataviz](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/dataviz/STYLE.md) | Core | Benchmark Desk |
| 95 | [white-model](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/white-model/STYLE.md) | Skip | needs geographic data |
| 96 | [data-physical](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/data-physical/STYLE.md) | Core | Benchmark Desk |
| 97 | [transit-map](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/transit-map/STYLE.md) | Core | Signal Path |
| 98 | [map-explainer](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/map-explainer/STYLE.md) | Skip | needs geographic data |
| 99 | [pip-simulation](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/styles/pip-simulation/STYLE.md) | Guest | Evolution and natural selection |

## Credit and licence
The guides are Lemo-Opuscar by Lemomo (LemoLab), [upstream](https://github.com/lemomo-ai/lemo-opuscar), bundled in [third_party](https://github.com/vibe-coder-swaroop/remotion-mcp-app/blob/main/third_party/lemo-opuscar/LICENSE). Guide text is CC BY-NC 4.0 (non-commercial). This file summarises ideas in our own words. Do not copy guide text, demo films or their assets into videos, and check the licence before using anything more on a monetised channel.
