---
name: librosa-beat-sync
description: Analyze music tempo, beat and onset timestamps, phrase boundaries, and synchronize Remotion edits to audio.
---

# Audio analysis and beat-synchronized editing with librosa

Use when edits should follow music, rhythm, percussion, voice activity, onsets, tempo changes, or musical sections.

## Engine
librosa is a Python library for audio and music analysis: https://github.com/librosa/librosa . It is ISC-licensed. Use `submit_engine_job` with `engine=librosa`, base64 audio, and a supported audio format (`wav`, `mp3`, `flac`, `ogg`, `m4a`; max 20 MB). Poll `get_engine_job_status`, then call `get_engine_job_output` for tempo, beat, and onset timestamps. Analysis is limited to 240 seconds. If the worker is not configured, use a Remotion-native fallback based on user-supplied timing cues.

## Analysis workflow
1. Load the source audio without changing its duration. Record sample rate, channel handling, and offset.
2. Estimate tempo and beat frames with librosa.beat.beat_track. Detect sharper transients with librosa.onset.onset_detect. Convert frame indices to seconds with librosa.frames_to_time.
3. Inspect the beat map against the actual waveform/music. Tempo estimation can be half-time/double-time or drift; correct it manually when necessary.
4. Mark phrase boundaries and strong accents separately. A beat grid is not the same as downbeat detection; infer bar structure only when meter and alignment are clear.
5. Return a compact timing map: tempo estimate, beat timestamps in seconds, strong onset timestamps, phrase markers, audio offset, and confidence/notes.
6. Convert seconds to Remotion frames using round(seconds * fps). Keep audio and video offsets explicit.

## Editing rules
- Place major cuts on strong beats or phrase boundaries; do not cut on every beat by default.
- Use shorter motion accents for subdivisions and longer shots for sustained musical phrases.
- Align text reveals and transitions to meaningful accents.
- Preserve the original audio unless the user requests remixing; avoid clipping and abrupt audio cuts.
- If tempo changes, use local beat timestamps rather than a constant BPM formula.

## Example Python analysis
Use a worker with librosa installed to load the audio, run beat_track and onset_detect, then serialize timestamps as JSON. The Remotion side should consume only the resulting timestamp map; do not attempt to import Python packages into the Node renderer.
