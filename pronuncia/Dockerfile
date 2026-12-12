# Serviço de pronúncia (OpenPronounce + FastAPI). Só CPU.
#
# Os modelos Wav2Vec2 (~1,2 GB no modo leve) são baixados na primeira vez que o
# serviço sobe e ficam no volume /models: as próximas subidas são rápidas.
FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    HF_HOME=/models \
    PRONUNCIA_MODO=leve

# ffmpeg: decodifica as gravações do navegador (webm/opus, m4a); espeak-ng: fonemas do italiano
RUN apt-get update \
 && apt-get install -y --no-install-recommends ffmpeg espeak-ng libsndfile1 \
 && rm -rf /var/lib/apt/lists/*

WORKDIR /app
RUN python -m pip install --upgrade pip
# rodas de CPU do PyTorch: bem menores que as com CUDA
RUN pip install torch --index-url https://download.pytorch.org/whl/cpu
COPY requirements.txt ./
RUN pip install -r requirements.txt
COPY server.py ./

VOLUME /models
EXPOSE 8000
HEALTHCHECK --interval=60s --timeout=5s --start-period=60s \
  CMD python -c "import sys,urllib.request; sys.exit(0 if urllib.request.urlopen('http://localhost:8000/health', timeout=4).status == 200 else 1)"
CMD ["uvicorn", "server:app", "--host", "0.0.0.0", "--port", "8000", "--workers", "1"]
