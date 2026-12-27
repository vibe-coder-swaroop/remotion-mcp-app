"""Runs inside the sandbox, in the job workspace: request.json -> result.json (and processed.wav)."""
import json, os
import numpy as np, librosa, soundfile as sf

req = json.load(open("request.json")); HOP = 512


def progress(value, stage):
    with open("progress.tmp", "w") as f: json.dump({"progress": value, "stage": stage}, f)
    os.replace("progress.tmp", "progress.json")


def series(values, times, points=400):
    """Bucket a per-frame curve into at most `points` means, so results stay small."""
    n = min(points, len(values)); idx = np.linspace(0, len(values), n + 1).astype(int)
    return {"times_seconds": [round(float(times[i]), 3) for i in idx[:-1]], "values": [round(float(np.mean(values[a:b])), 5) for a, b in zip(idx, idx[1:])]}


def rounded(values, digits=3): return [round(float(v), digits) for v in np.asarray(values).reshape(-1)[:5000]]


info = sf.info(req["source"])
progress(15, "decoding")
if req["operation"] == "process":
    p = req["process"]
    y, sr = librosa.load(req["source"], sr=None, mono=False, duration=req["max_seconds"])
    before = y.shape[-1] / sr; applied = []
    if p["trim_silence_db"]:
        _, (a, b) = librosa.effects.trim(y, top_db=p["trim_silence_db"]); y = y[..., a:b]; applied.append("trim_silence")
    if p["time_stretch"] != 1: progress(40, "time stretch"); y = librosa.effects.time_stretch(y, rate=p["time_stretch"]); applied.append("time_stretch")
    if p["pitch_steps"]: progress(65, "pitch shift"); y = librosa.effects.pitch_shift(y, sr=sr, n_steps=p["pitch_steps"]); applied.append("pitch_shift")
    if p["normalize"] and np.max(np.abs(y)) > 0: y = librosa.util.normalize(y, axis=None) * 0.98; applied.append("normalize")
    if not y.size: raise SystemExit("Nothing is left of the audio after processing")
    sf.write("processed.wav", y.T, sr, subtype="PCM_16")
    result = {"engine": "librosa", "version": librosa.__version__, "applied": applied, "sample_rate": sr, "channels": 1 if y.ndim == 1 else y.shape[0], "input_seconds": round(before, 3), "duration_seconds": round(y.shape[-1] / sr, 3)}
else:
    want = set(req["features"])
    y, sr = librosa.load(req["source"], sr=22050, mono=True, duration=req["max_seconds"])
    if not y.size: raise SystemExit("Audio file contains no decodable samples")
    duration = len(y) / sr; silent = float(np.max(np.abs(y))) < 1e-4
    progress(30, "beat tracking")
    env = librosa.onset.onset_strength(y=y, sr=sr, hop_length=HOP)
    times = librosa.times_like(env, sr=sr, hop_length=HOP)
    if silent: tempo, beats, onsets = 0.0, np.array([], int), np.array([], int)
    else:
        tempo, beats = librosa.beat.beat_track(onset_envelope=env, sr=sr, hop_length=HOP); tempo = float(np.atleast_1d(tempo)[0])
        onsets = librosa.onset.onset_detect(onset_envelope=env, sr=sr, hop_length=HOP)
    bt = librosa.frames_to_time(beats, sr=sr, hop_length=HOP)
    peak = float(env.max()) or 1.0
    result = {"engine": "librosa", "version": librosa.__version__, "sample_rate": sr, "source_sample_rate": info.samplerate, "source_channels": info.channels, "source_duration_seconds": round(info.duration, 3),
              "duration_seconds": round(duration, 3), "truncated": info.duration > duration + 0.05, "tempo_bpm_estimate": round(tempo, 2), "beat_times_seconds": rounded(bt), "beat_strengths": rounded(env[beats] / peak) if len(beats) else [],
              "onset_times_seconds": rounded(librosa.frames_to_time(onsets, sr=sr, hop_length=HOP)), "beat_count": len(beats), "onset_count": len(onsets),
              "notes": ["Tempo estimates can be half-time or double-time.", "Beats carry no bar position: downbeats are not detected."]}
    if len(bt) > 2: result["tempo_bpm_from_intervals"] = round(60 / float(np.median(np.diff(bt))), 2)
    progress(50, "features")
    S = np.abs(librosa.stft(y, hop_length=HOP)) if want & {"rms", "spectral", "chroma", "segments", "mfcc", "spectrogram"} else None
    rms = librosa.feature.rms(S=S)[0] if S is not None else None
    if "rms" in want: result["rms"] = series(rms, times)
    if "silence" in want: result["non_silent_intervals_seconds"] = [] if silent else [[round(a / sr, 3), round(b / sr, 3)] for a, b in librosa.effects.split(y, top_db=40)][:1000]
    if S is not None:
        mel = librosa.feature.melspectrogram(S=S ** 2, sr=sr); mfcc = librosa.feature.mfcc(S=librosa.power_to_db(mel, ref=np.max), n_mfcc=13); chroma = librosa.feature.chroma_stft(S=S ** 2, sr=sr)
        if "spectral" in want:
            result["spectral"] = {"centroid_hz": series(librosa.feature.spectral_centroid(S=S, sr=sr)[0], times, 200), "rolloff_hz": series(librosa.feature.spectral_rolloff(S=S, sr=sr)[0], times, 200)}
        if "spectrogram" in want:
            db = librosa.power_to_db(librosa.feature.melspectrogram(S=S ** 2, sr=sr, n_mels=32), ref=np.max); idx = np.linspace(0, db.shape[1], min(200, db.shape[1]) + 1).astype(int)
            result["mel_spectrogram_db"] = {"bands": 32, "times_seconds": rounded(times[idx[:-1]]), "frames": [[round(float(v), 1) for v in db[:, a:b].mean(axis=1)] for a, b in zip(idx, idx[1:])]}
        if "mfcc" in want: result["mfcc"] = {"mean": rounded(mfcc.mean(1), 2), "std": rounded(mfcc.std(1), 2)}
        if "chroma" in want: result["chroma"] = {"pitch_classes": ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"], "mean": rounded(chroma.mean(1))}
        if "segments" in want:
            progress(80, "segmentation")
            feats = np.vstack([librosa.util.normalize(mfcc, axis=1), chroma, 3 * rms[None, :] / (rms.max() or 1)])
            sync = beats if len(beats) > 8 else np.arange(0, feats.shape[1], max(1, sr // HOP // 2))
            blocks = librosa.util.sync(feats, sync); starts = np.concatenate([[0.0], librosa.frames_to_time(sync, sr=sr, hop_length=HOP)])[: blocks.shape[1]]
            k = int(np.clip(round(duration / 12), 1, 16)); k = min(k, blocks.shape[1])
            bounds = [0.0, *[float(starts[i]) for i in librosa.segment.agglomerative(blocks, k) if starts[i] > 0.5]] if k > 1 else [0.0]
            ends = [*bounds[1:], duration]
            def level(a, b):
                mask = (times[: len(rms)] >= a) & (times[: len(rms)] < b)
                return float(rms[mask].mean()) if b - a > 0.05 and np.any(mask) else 0.0
            top = max(level(a, b) for a, b in zip(bounds, ends)) or 1
            result["segments"] = [{"start_seconds": round(a, 3), "end_seconds": round(b, 3), "energy": round(level(a, b) / top, 3)} for a, b in zip(bounds, ends)]
json.dump(result, open("result.json", "w"))
