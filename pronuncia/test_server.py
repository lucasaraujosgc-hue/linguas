"""Testes do serviço de pronúncia, com um OpenPronounce falso (sem baixar modelos).

    pip install fastapi httpx python-multipart pytest
    pytest pronuncia
"""

import os
import sys
import types

import pytest

os.environ["PRONUNCIA_AQUECER"] = "0"
sys.path.insert(0, os.path.dirname(__file__))

falso = types.ModuleType("openpronounce")
falso.chamadas = []


def _load_audio(caminho):
    with open(caminho, "rb") as f:
        dados = f.read()
    if dados.startswith(b"RUIM"):
        raise RuntimeError("formato desconhecido")
    segundos = 40 if dados.startswith(b"LONGO") else 2
    return [0.0] * (16000 * segundos)


def _compare(onda, texto, lang="en", **opcoes):
    falso.chamadas.append({"texto": texto, "lang": lang, "opcoes": opcoes})
    return {
        "score": 71.4,
        "scores": {"total": 71.4, "accuracy": 74.0, "fluency": 69.5, "prosodic": 66.0},
        "transcribe": None,
        "reliable": False,
        "reasons": ["not said: think", "recording too quiet"],
        "audio_quality": {"duration": 2.0, "issues": ["too_quiet"]},
        "differences": {
            "words": [
                {"word": "I", "expected": ["aɪ"], "actual": ["aɪ"], "confidence": 0.02, "mispronounced": False, "phones": []},
                {
                    "word": "think",
                    "expected": ["θ", "ɪ", "ŋ", "k"],
                    "actual": ["t", "ɪ", "ŋ", "k"],
                    "confidence": 0.91,
                    "mispronounced": True,
                    "phones": [
                        {"expected": "θ", "heard": "t", "confidence": 0.9},
                        {"expected": "ɪ", "heard": "ɪ", "confidence": 0.1},
                    ],
                },
            ]
        },
    }


falso.load_audio = _load_audio
falso.compare_audio_with_text = _compare
sys.modules["openpronounce"] = falso

import server  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

cliente = TestClient(server.app)
AUDIO = b"\x1aE\xdf\xa3" + b"\x00" * 4000


@pytest.fixture(autouse=True)
def limpar():
    falso.chamadas.clear()
    server.estado.update({"pronto": False, "carregando": False, "erro": None})
    yield


def test_health():
    r = cliente.get("/health")
    assert r.status_code == 200
    j = r.json()
    assert j["status"] == "ok" and j["modo"] == "leve" and j["idiomas"] == ["en", "it"]


def test_assess_resume_em_portugues():
    r = cliente.post("/assess", files={"file": ("g.webm", AUDIO, "audio/webm")}, data={"text": "I think so", "lang": "en"})
    assert r.status_code == 200, r.text
    j = r.json()
    assert j["nota"] == 71.4
    assert j["notas"] == {"total": 71.4, "precisao": 74.0, "fluencia": 69.5, "prosodia": 66.0}
    assert j["confiavel"] is False
    assert j["motivos"] == ["não falou: think", "volume muito baixo: fale mais perto do microfone"]
    erradas = [p for p in j["palavras"] if p["erro"]]
    assert erradas[0]["palavra"] == "think" and erradas[0]["esperado"] == "θɪŋk" and erradas[0]["ouvido"] == "tɪŋk"
    assert erradas[0]["sons"] == [{"esperado": "θ", "ouvido": "t"}]
    assert falso.chamadas[0]["opcoes"] == {"acoustic": False, "transcription": False, "prosody": False}
    assert server.estado["pronto"] is True


def test_italiano_aceito():
    r = cliente.post("/assess", files={"file": ("g.m4a", AUDIO, "audio/mp4")}, data={"text": "Buongiorno", "lang": "it"})
    assert r.status_code == 200
    assert falso.chamadas[0]["lang"] == "it"


@pytest.mark.parametrize(
    "dados,campos,status",
    [
        (AUDIO, {"text": "Hola", "lang": "es"}, 422),
        (AUDIO, {"text": "   ", "lang": "en"}, 422),
        (AUDIO, {"text": "x" * 301, "lang": "en"}, 422),
        (b"\x00" * 10, {"text": "Hi there", "lang": "en"}, 422),
        (b"RUIM" + b"\x00" * 4000, {"text": "Hi there", "lang": "en"}, 422),
        (b"LONGO" + b"\x00" * 4000, {"text": "Hi there", "lang": "en"}, 422),
    ],
)
def test_entradas_invalidas(dados, campos, status):
    r = cliente.post("/assess", files={"file": ("g.webm", dados, "audio/webm")}, data=campos)
    assert r.status_code == status
    assert falso.chamadas == []


def test_modelos_carregando():
    server.estado["carregando"] = True
    r = cliente.post("/assess", files={"file": ("g.webm", AUDIO, "audio/webm")}, data={"text": "Hi there", "lang": "en"})
    assert r.status_code == 503
    assert "carregando" in r.json()["detail"]


def test_erro_ao_carregar_modelos():
    server.estado["erro"] = "falha ao carregar os modelos de pronúncia: sem espaço"
    r = cliente.post("/assess", files={"file": ("g.webm", AUDIO, "audio/webm")}, data={"text": "Hi there", "lang": "en"})
    assert r.status_code == 503
