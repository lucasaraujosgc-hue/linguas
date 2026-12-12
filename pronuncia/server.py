"""Serviço de pronúncia da Academia de Línguas: o OpenPronounce numa API pequena.

    POST /assess   multipart: file (áudio), text (frase esperada), lang ("en" ou "it")
    GET  /health   {"status": "ok", "pronto": ..., "carregando": ..., "modo": ..., "idiomas": [...]}

Modo "leve" (padrão): só o reconhecedor de fonemas do OpenPronounce, um Wav2Vec2
multilíngue de ~1,2 GB que serve para inglês e italiano. Dá a nota (0 a 100), as
palavras com erro e os sons trocados.

Modo "completo": também transcreve as palavras ouvidas, com um Wav2Vec2 a mais por
idioma (~1,2 GB cada). Precisa de bem mais memória.

O OpenPronounce (https://github.com/OpenPronounce/OpenPronounce) é software livre sob
a licença AGPL-3.0; este serviço também.
"""

import logging
import os
import tempfile
import threading
from contextlib import asynccontextmanager

from fastapi import FastAPI, File, Form, HTTPException, UploadFile

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("pronuncia")

MODO = os.environ.get("PRONUNCIA_MODO", "leve").strip().lower()
IDIOMAS = [x.strip() for x in os.environ.get("PRONUNCIA_IDIOMAS", "en,it").split(",") if x.strip()]
MAX_BYTES = int(float(os.environ.get("PRONUNCIA_MAX_MB", "8")) * 1024 * 1024)
MAX_SEGUNDOS = float(os.environ.get("PRONUNCIA_MAX_SEGUNDOS", "30"))
AQUECER = os.environ.get("PRONUNCIA_AQUECER", "1").strip().lower() not in ("0", "false", "nao", "não", "no")
TAXA = 16000

estado = {"pronto": False, "carregando": False, "erro": None}
# Uma análise por vez: numa VPS pequena, duas ao mesmo tempo podem estourar a memória.
trava = threading.Lock()

MOTIVOS = {
    "recording too short": "gravação curta demais",
    "recording silent": "gravação sem som",
    "recording too quiet": "volume muito baixo: fale mais perto do microfone",
    "recording clipped": "áudio estourado: fale um pouco mais longe do microfone",
    "recording noisy": "muito ruído no ambiente",
    "the recording does not match the sentence": "a gravação não corresponde à frase",
    "speech that is not in the sentence": "você falou algo que não está na frase",
}


def opcoes():
    """Opções do OpenPronounce para o modo escolhido (sempre sem a voz sintética de referência)."""
    if MODO == "completo":
        return {"acoustic": False, "prosody": False}
    return {"acoustic": False, "transcription": False, "prosody": False}


def aquecer():
    """Carrega (e, na primeira vez, baixa) os modelos antes da primeira gravação."""
    estado["carregando"] = True
    try:
        from openpronounce import phones

        phones._load_model()
        if MODO == "completo":
            from openpronounce import speech
            from openpronounce.languages import get_language

            for lang in IDIOMAS:
                speech._load_models(get_language(lang).asr_model)
        estado["pronto"] = True
        logger.info("modelos prontos (modo %s)", MODO)
    except Exception as e:  # noqa: BLE001
        logger.exception("falha ao carregar os modelos")
        estado["erro"] = f"falha ao carregar os modelos de pronúncia: {e}"
    finally:
        estado["carregando"] = False


@asynccontextmanager
async def ciclo_de_vida(_app):
    if AQUECER:
        threading.Thread(target=aquecer, daemon=True).start()
    yield


app = FastAPI(title="Pronúncia (OpenPronounce)", version="1.0.0", lifespan=ciclo_de_vida)


def traduzir_motivo(m):
    if m.startswith("not said: "):
        return "não falou: " + m[len("not said: "):]
    return MOTIVOS.get(m, m)


def juntar(v):
    if isinstance(v, (list, tuple)):
        return "".join(str(x) for x in v)
    return v or ""


def resumir(r, lang):
    """Reduz o resultado do OpenPronounce ao que o app usa (em português)."""
    d = r.get("differences") or {}
    palavras = []
    for w in d.get("words") or []:
        erro = bool(w.get("mispronounced") or w.get("missing"))
        sons = []
        if erro:
            for ph in w.get("phones") or []:
                esperado, ouvido = juntar(ph.get("expected")), juntar(ph.get("heard"))
                if esperado != ouvido:
                    sons.append({"esperado": esperado, "ouvido": ouvido or "∅"})
        palavras.append(
            {
                "palavra": w.get("word"),
                "erro": erro,
                "faltou": bool(w.get("missing")),
                "esperado": juntar(w.get("expected")),
                "ouvido": juntar(w.get("actual")),
                "confianca": w.get("confidence"),
                "sons": sons[:8],
            }
        )
    if not palavras:
        for e in d.get("errors") or []:
            palavras.append(
                {
                    "palavra": e.get("word"),
                    "erro": True,
                    "faltou": bool(e.get("missing")),
                    "esperado": juntar(e.get("expected")),
                    "ouvido": juntar(e.get("actual")),
                    "confianca": e.get("confidence"),
                    "sons": [],
                }
            )
    s = r.get("scores") or {}
    return {
        "nota": r.get("score"),
        "notas": {"total": s.get("total"), "precisao": s.get("accuracy"), "fluencia": s.get("fluency"), "prosodia": s.get("prosodic")},
        "confiavel": bool(r.get("reliable", True)),
        "motivos": [traduzir_motivo(m) for m in r.get("reasons") or []],
        "transcricao": r.get("transcribe"),
        "palavras": palavras,
        "qualidade": r.get("audio_quality"),
        "idioma": lang,
        "modo": MODO,
        "fonte": "openpronounce",
    }


@app.get("/health")
def health():
    return {"status": "ok", "pronto": estado["pronto"], "carregando": estado["carregando"], "erro": estado["erro"], "modo": MODO, "idiomas": IDIOMAS}


@app.post("/assess")
def assess(file: UploadFile = File(...), text: str = Form(...), lang: str = Form("en")):
    lang = lang.strip().lower()
    if lang not in IDIOMAS:
        raise HTTPException(status_code=422, detail=f"idioma não suportado: {lang} (use {', '.join(IDIOMAS)})")
    text = text.strip()
    if not text or len(text) > 300:
        raise HTTPException(status_code=422, detail="frase vazia ou longa demais")
    dados = file.file.read(MAX_BYTES + 1)
    if len(dados) > MAX_BYTES:
        raise HTTPException(status_code=413, detail="gravação grande demais")
    if len(dados) < 1000:
        raise HTTPException(status_code=422, detail="gravação vazia ou curta demais")
    if estado["erro"]:
        raise HTTPException(status_code=503, detail=estado["erro"])
    if estado["carregando"]:
        raise HTTPException(
            status_code=503,
            detail="Os modelos de pronúncia ainda estão carregando (na primeira vez, o download leva alguns minutos). Tente de novo em instantes.",
        )

    import openpronounce

    sufixo = os.path.splitext(file.filename or "")[1] or ".webm"
    fd, caminho = tempfile.mkstemp(suffix=sufixo, prefix="pronuncia-")
    try:
        with os.fdopen(fd, "wb") as f:
            f.write(dados)
        try:
            onda = openpronounce.load_audio(caminho)
        except Exception as e:  # noqa: BLE001
            logger.warning("áudio ilegível: %s", e)
            raise HTTPException(status_code=422, detail="não consegui ler o áudio (formato não suportado)") from e
    finally:
        try:
            os.remove(caminho)
        except OSError:
            pass

    if len(onda) / TAXA > MAX_SEGUNDOS:
        raise HTTPException(status_code=422, detail=f"gravação longa demais (máximo {MAX_SEGUNDOS:.0f} segundos)")

    with trava:
        try:
            r = openpronounce.compare_audio_with_text(onda, text, lang=lang, **opcoes())
        except ValueError as e:
            raise HTTPException(status_code=422, detail=str(e)) from e
        except Exception as e:  # noqa: BLE001
            logger.exception("falha na análise")
            raise HTTPException(status_code=500, detail="falha na análise da pronúncia") from e
    estado["pronto"] = True
    return resumir(r, lang)
