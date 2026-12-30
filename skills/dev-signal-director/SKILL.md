---
name: dev-signal-director
description: Direct a Dev Signal video so it does not look like the last one. Use before every create_dev_signal_video call with style "mix", to choose openers, page shots, cuts, looks, captions and where the mascot appears.
---

# Dev Signal Director

The code holds the pieces. This skill is how to combine them. Never reuse the previous video's shot list.

## Pieces (the `shot` object on each scene)

| axis | options |
| --- | --- |
| `opener` | `none`, `headline-slam`, `host` (mascot presents), `big-stat`, `crossed`, `terminal`, `quote-type` |
| `frame` | `card`, `full` (edge to edge), `tilt` (3D), `magnify` (lens travels the quote), `lift` (quote pulled out of the page) |
| `cut` | `circle`, `slash`, `whip`, `zoom`, `glitch`, `blinds`, `flash` |
| `look` | `slash`, `frost`, `keynote`, `crt`, `blueprint`, `halftone`, `spotlight` |
| `caption` | `pop`, `bubble` (mascot speaks), `slam` (one big word), `underline` |
| `host` | `left`, `right`, `none` |

Needs: `big-stat` needs `proof.stat`; `crossed` needs `proof.crossed`; `terminal` needs a command as the quote; `quote-type`, `magnify` and `lift` need `proof`; `bubble` needs the host.

Leave any axis out and the server picks one that differs from the scene before. The result lists the shots used.

## How to direct
1. Decide the video's mood from the story, then pick two or three looks that suit it:
   - speed or benchmark: `slash`, `spotlight`, `keynote`
   - warning, catch or licence: `halftone`, `frost`
   - terminal or systems tool: `crt`, `blueprint`
2. Match the shot to what the line says:
   - a number is the news: `big-stat`, then `magnify`
   - something is not needed or replaced: `crossed`
   - an install or run command: `terminal`, `crt`
   - the exact wording matters: `quote-type`, then `lift`
   - a surprising claim at the start: `headline-slam` or `host`
3. Pace it: a hard cut (`flash`, `whip`, `glitch`) into a surprise, a soft one (`circle`, `zoom`) into an explanation. `slam` captions only for one or two short scenes.
4. Choose only the shots that matter to the story. Leave the rest to the server.
5. Check the last video's shot list, if you have it. Change the opening scene's opener, look and frame.
6. Not happy with the mix? Send a different `variation` number.

## What stays the same (the brand)
Logo, series name, Signal Blue and Amber, the Pulse-Bot mascot at least once, and the `@DevSignal_yt` end button. Every fact on screen comes from the scene's script and proof.
