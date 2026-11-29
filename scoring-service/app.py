"""Scribe scoring service — CBT-TQS (spec §8.1).

FastAPI + sentence-transformers (all-MiniLM-L6-v2).

  GET  /health -> {"status": "ok", "model": "all-MiniLM-L6-v2"}
       (client pings on load to wake a sleeping server)
  POST /score  { questionId, rubricVersion, rubric: [{id,text,marks}], answer }
       -> { points: [ { rubricId, bestSentence, similarity } ] }
       RAW similarities only; θ, covered/uncertain, S, suggested mark and flags
       are computed in the client scoring module.

Privacy/safety: CORS limited to own origin; request size cap; per-IP rate limit;
the service does NOT store or log answer text. No answer logging anywhere.
"""

from __future__ import annotations

import hashlib
import os
import re
import threading
import time
from collections import defaultdict

import numpy as np
from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

MODEL_NAME = "all-MiniLM-L6-v2"
MAX_ANSWER_CHARS = 20_000
RATE_LIMIT_PER_MIN = 120

app = FastAPI(title="Scribe Scoring Service", version="0.1.0")

_allowed_origins = [
    o.strip() for o in os.environ.get("ALLOWED_ORIGINS", "http://localhost:5173").split(",") if o.strip()
]
app.add_middleware(
    CORSMiddleware,
    allow_origins=_allowed_origins,
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)

# ---------------------------------------------------------------------------
# Model (loaded once at startup)
# ---------------------------------------------------------------------------
_model = None
_model_lock = threading.Lock()


def get_model():
    global _model
    if _model is None:
        with _model_lock:
            if _model is None:
                from sentence_transformers import SentenceTransformer
                _model = SentenceTransformer(MODEL_NAME)
    return _model


@app.on_event("startup")
def _load() -> None:
    try:
        get_model()
    except Exception:
        # /health still responds; /score will retry lazily. Never log answer text.
        pass


# ---------------------------------------------------------------------------
# Per-IP rate limit (in-memory)
# ---------------------------------------------------------------------------
_hits: dict[str, list[float]] = defaultdict(list)


def _rate_limit(ip: str) -> None:
    now = time.time()
    window = [t for t in _hits[ip] if now - t < 60]
    window.append(now)
    _hits[ip] = window
    if len(window) > RATE_LIMIT_PER_MIN:
        raise HTTPException(status_code=429, detail="rate limit exceeded")


# ---------------------------------------------------------------------------
# Schemas
# ---------------------------------------------------------------------------
class RubricItem(BaseModel):
    id: str
    text: str
    marks: float = 0


class ScoreRequest(BaseModel):
    questionId: str = ""
    rubricVersion: str = ""
    rubric: list[RubricItem] = Field(default_factory=list)
    answer: str = ""


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------
_SENT_SPLIT = re.compile(r"(?<=[.!?])\s+|\n+")


def split_sentences(text: str) -> list[str]:
    text = (text or "").strip()
    if not text:
        return []
    parts = _SENT_SPLIT.split(text)
    return [p.strip() for p in parts if p.strip()]


def _hash(text: str) -> str:
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


# rubric embeddings cached in memory by text hash (spec §8.1)
_rubric_emb_cache: dict[str, np.ndarray] = {}
_cache_lock = threading.Lock()


def _embed(texts: list[str]) -> np.ndarray:
    model = get_model()
    if not texts:
        return np.zeros((0, 384), dtype=np.float32)
    return np.asarray(model.encode(texts, convert_to_numpy=True, normalize_embeddings=True))


def _rubric_embedding(text: str) -> np.ndarray:
    h = _hash(text)
    with _cache_lock:
        cached = _rubric_emb_cache.get(h)
    if cached is not None:
        return cached
    emb = _embed([text])[0]
    with _cache_lock:
        _rubric_emb_cache[h] = emb
    return emb


# ---------------------------------------------------------------------------
# Routes
# ---------------------------------------------------------------------------
@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok", "model": MODEL_NAME}


@app.post("/score")
def score(req: ScoreRequest, request: Request) -> dict:
    ip = request.client.host if request.client else "unknown"
    _rate_limit(ip)

    answer = req.answer or ""
    if len(answer) > MAX_ANSWER_CHARS:
        raise HTTPException(status_code=413, detail="answer too large")

    sentences = split_sentences(answer)
    sent_emb = _embed(sentences)  # (n, d), normalised

    points = []
    for rp in req.rubric:
        rub = _rubric_embedding(rp.text)  # (d,)
        best_sim = 0.0
        best_sentence = ""
        if sentences:
            sims = sent_emb @ rub  # cosine (both normalised)
            idx = int(np.argmax(sims))
            best_sim = float(max(0.0, sims[idx]))
            best_sentence = sentences[idx]
        points.append({"rubricId": rp.id, "bestSentence": best_sentence, "similarity": round(best_sim, 4)})

    # NOTE: never log `answer` or `bestSentence`. No persistence of answer text.
    return {"points": points}
