# librosa 1.1, the release pinned in upstream/librosa, needs Python 3.13
FROM python:3.13-slim
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 PIP_NO_CACHE_DIR=1
RUN apt-get update && apt-get install -y --no-install-recommends ffmpeg libcairo2-dev libpango1.0-dev pkg-config build-essential libffi-dev texlive-latex-extra texlive-fonts-recommended dvisvgm && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY app.py jobs.py sandbox.py ./
COPY engines ./engines
RUN useradd --system --uid 10001 --create-home worker && mkdir -p /data/jobs && chown -R worker:worker /app /data
USER 10001:10001
EXPOSE 8010
HEALTHCHECK --interval=30s --timeout=5s --start-period=120s --retries=3 CMD python -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8010/healthz', timeout=3)"
CMD ["uvicorn", "app:app", "--host", "0.0.0.0", "--port", "8010", "--workers", "1"]
