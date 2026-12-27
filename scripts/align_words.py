#!/usr/bin/env python3
"""Time each word of a known script against its voiceover. Prints JSON [{text,start,end}]."""
import difflib, json, os, re, sys
from faster_whisper import WhisperModel

def norm(w):
    return re.sub(r"[^a-z0-9]", "", w.lower())

jobs = json.load(sys.stdin)  # [{audio, script}]
model = WhisperModel("base.en", device="cpu", compute_type="int8",
                     download_root=os.environ.get("WHISPER_MODEL_DIR"))
out = []
for job in jobs:
    segments, _ = model.transcribe(job["audio"], word_timestamps=True, language="en")
    heard = [(norm(w.word), w.start, w.end) for s in segments for w in (s.words or [])]
    heard = [h for h in heard if h[0]]
    words = job["script"].split()
    times = [None] * len(words)
    norm_words = [norm(w) for w in words]
    word_idx = [idx for idx, nw in enumerate(norm_words) if nw]
    matcher = difflib.SequenceMatcher(a=[norm_words[idx] for idx in word_idx], b=[h[0] for h in heard], autojunk=False)
    for a, b, size in matcher.get_matching_blocks():
        for k in range(size):
            times[word_idx[a + k]] = (heard[b + k][1], heard[b + k][2])
    matched = sum(t is not None for t in times)
    required = len(word_idx)
    if not heard or required == 0 or matched < 0.5 * required:
        sys.exit(f"Voiceover does not match its script ({matched}/{required} words matched).")
    end_of_audio = heard[-1][2]
    i = 0
    while i < len(words):  # spread unmatched words over the gap between matched neighbours
        if times[i] is None:
            j = i
            while j < len(words) and times[j] is None:
                j += 1
            lo = times[i - 1][1] if i else 0.0
            hi = times[j][0] if j < len(words) else end_of_audio
            step = max(hi - lo, 0.0) / (j - i)
            for k in range(i, j):
                times[k] = (lo + step * (k - i), lo + step * (k - i + 1))
            i = j
        else:
            i += 1
    out.append([{"text": w, "start": round(t[0], 3), "end": round(t[1], 3)} for w, t in zip(words, times)])
print(json.dumps(out))
