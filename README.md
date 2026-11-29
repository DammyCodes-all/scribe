# Scribe

**CBT-TQS prototype — Enhancement of the CBT Centre through Integration of Theory Question Support (CBT-TQS)**

Department of Computer Science, Lagos State University, Ojo · Supervisor: Dr. K.A. Sotonwa

A front-end interactive prototype (plus one small hosted scoring service) demonstrating a mixed
objective + theory exam, pre-scored theory answers, and lecturer review / override / release.
**Core message: the system only *suggests* marks. The lecturer always has the final say.**
This is not the production system. Every page shows **"Prototype: simulated data and scoring."**
Evaluation figures (QWK, MAE, SUS, …) are placeholders labelled **"To be measured during pilot."**
— never fabricated.

- No database and no full backend. All state is React state persisted to `localStorage`.
- Scoring is real logic: deterministic keyword matching + Sentence-BERT semantic matching.
  Scores are advisory only; they never set a final mark.
- Seed scripts use pre-computed scores (cached JSON); live scoring falls back to a simple
  offline method if the scoring service is asleep or unreachable.

> **Status:** Phases 1–7 of **[BUILD-PLAN.md](BUILD-PLAN.md)** are implemented — full stack
> installed, routing + layout + banner, seed data + `localStorage` + Reset demo, candidate exam
> (timer/autosave/power-failure/submit), real scoring (`scoring.ts` + FastAPI Sentence-BERT
> service + `seed-scores.json` + offline fallback + `/pipeline`), lecturer dashboard + review +
> audit, results + release gating, admin (question bank live re-scoring + audit + status),
> landing + architecture + evaluation. **29 tests** (`npm test`); `npm run build` clean.
> Scaffold placeholders remain only where the spec marks future work; no fabricated evaluation
> numbers. Servers: Vite `:5173`, scoring `:8000`.

---

## Repo layout

```
/                     repo root  (project name: Scribe)
├── README.md
├── BUILD-PLAN.md
├── web/              React 18 + Vite + React Router + Tailwind CSS + Recharts (static site)
│   └── package name: scribe-web
└── scoring-service/  Python + FastAPI + sentence-transformers (all-MiniLM-L6-v2)
    ├── app.py
    ├── requirements.txt
    └── Dockerfile
```

---

## Tech stack

- **Web:** React 18, Vite, React Router, Tailwind CSS, Recharts. No UI framework beyond Tailwind.
- **Scoring service:** Python + FastAPI + `sentence-transformers` (`all-MiniLM-L6-v2`; ONNX or
  quantised build if the host has little memory).
- **Web** deployed on Vercel or Netlify (static). **Scoring service** on Hugging Face Spaces
  (free tier, preferred) or Render / Railway — **not** Vercel serverless (too small for the model).
- Front end reads the service address from `VITE_SCORING_URL`.
- Scoring cache in `localStorage`, keyed by hash of (question id, rubric version, answer text).
- Scoring logic lives in a single pure module: `web/src/scoring.ts`.
- The service returns raw similarities only; θ, covered/uncertain, S, suggested mark and flags
  are computed in the client. Candidates' devices download no model.

---

## Prerequisites

- **Node.js 18+** (tested on Node 22) and npm.
- **Python 3.11+** (tested on Python 3.13) with `pip`.
- **Docker** (optional, for the scoring service).

### Windows (PowerShell) notes

- `npm` on PowerShell resolves to a blocked `npm.ps1`. Use **`npm.cmd`**, or once:
  `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`.
- `python` may be a Microsoft Store stub. Use the **`py`** launcher (`py -m pip …`, `py -m venv …`),
  or inside the venv call `.venv\Scripts\python.exe`.
- Windows PowerShell 5.1 has no `&&`. Run commands separately or with `;`, or use PowerShell 7 / cmd / Git Bash.

---

## Install

### Web

```sh
cd web
npm install            # npm.cmd install on Windows PowerShell
cp .env.example .env   # then set VITE_SCORING_URL (optional; default http://127.0.0.1:8000)
```

### Scoring service

```sh
cd scoring-service
python -m venv .venv                 # py -m venv .venv on Windows
source .venv/bin/activate            # Windows: .venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

The `all-MiniLM-L6-v2` model weights are downloaded once by `sentence-transformers` (needs network
on first run); they run on the server — **users download no model**. On low-memory hosts use an
ONNX or quantised build. CPU-only PyTorch can be installed first to avoid a large CUDA download:

```sh
pip install torch --index-url https://download.pytorch.org/whl/cpu
pip install -r requirements.txt
```

---

## Run (servers stay running)

### Web (dev server)

```sh
cd web
npm run dev            # http://localhost:5173
```

### Scoring service

```sh
cd scoring-service
# venv active
uvicorn app:app --host 127.0.0.1 --port 8000     # or: .venv\Scripts\uvicorn app:app --port 8000
# health check:
curl http://127.0.0.1:8000/health     # {"status":"ok","model":"all-MiniLM-L6-v2"}
```

`GET /health` returns `{ "status": "ok", "model": "all-MiniLM-L6-v2" }`. The web client pings it
on load to wake a sleeping server. `POST /score` takes
`{ questionId, rubricVersion, rubric: [{ id, text, marks }], answer }` and returns per-point
`{ rubricId, bestSentence, similarity }`. Client checks cache first; on error or 20 s timeout it
uses the **offline fallback** (stop-word-stripped word overlap, covered ≥ 0.5, every point
uncertain → always review) and shows the "Offline fallback" badge. *(Endpoint body: Build Order step 3.)*

### Configuration

| Variable | Where | Purpose |
|---|---|---|
| `VITE_SCORING_URL` | `web/.env` | Base URL of the scoring service. |
| `ALLOWED_ORIGINS` | `scoring-service` | CORS allowed origin(s), comma-separated; default `http://localhost:5173`. Spec: CORS limited to the site's own origin. |

---

## Build

```sh
cd web
npm run build          # tsc + vite build → web/dist/   (run `npm run seed:score` upstream in CI if desired)
npm run preview        # serve the production build locally
```

### Seed score pre-computation

```sh
cd web
npm run seed:score     # pre-compute Sentence-BERT similarities → seed-scores.json (Build Order step 3)
```

Seed scripts (`SCR-001`…`SCR-008`) work with no scoring service using cached scores; only the live
candidate (`SCR-009`) and rubric edits call the service.

### Scoring service (Docker)

```sh
cd scoring-service
docker build -t scribe-scoring .
docker run -p 8000:8000 -e ALLOWED_ORIGINS=https://your-site.example scribe-scoring
```

---

## Deploy

### Web (static)

Deploy `web/dist/` to **Vercel** or **Netlify**. Set `VITE_SCORING_URL` to your hosted scoring
service URL at build time. The web app needs no backend of its own.

### Scoring service

Deploy `scoring-service/` (with `Dockerfile`) to **Hugging Face Spaces** (free tier, preferred) or
**Render / Railway**. Expose port `8000`. Set `ALLOWED_ORIGINS` to the web site's origin. CORS is
limited to the site's own origin; request size cap; per-IP rate limit; **the service does not
store or log answer text**. Open the site a few minutes before a defence to keep-warm a sleeping
free host. In the proposed system this service runs on the CBT centre's own server; no answers go
to any third-party AI provider.

---

## Reset demo

A **Reset demo** button in the header restores the seed data: it clears the app's `localStorage`
keys and re-seeds in-memory state, then writes an `audit` entry (`demo reset`). Reloading the page
keeps persisted state; **Reset demo** returns the panel to the known-good seed. *(Wiring: Build
Order step 1.)* No data leaves the browser except scoring requests to the team-controlled scoring
service. Seed demo works fully with the network off / scoring service asleep.

---

## Roles (demo login, no real auth)

- **Candidate** — take exam (Section A objective + Section B theory); practice mode; autosave;
  power-failure recovery.
- **Lecturer** — review queue, override marks, release results. Blind marking; no candidate names.
- **Administrator** — manage question bank, view audit log, system status.
- A **role switcher** in the header lets the presenter jump between roles; no real authentication.

---

## Non-goals

Real authentication, a real database, on-device model inference, rich-text answers, diagram or
equation input, handwriting recognition, remote proctoring, payment, multi-institution support.

---

## Build plan

See **[BUILD-PLAN.md](BUILD-PLAN.md)**. Spec **Build order** (§12):

1. Project setup, routing, layout, seed data, `localStorage` persistence, Reset demo
2. Candidate exam (timer, navigator, autosave, power-failure recovery, submit)
3. Scoring service (FastAPI + Sentence-BERT), client `scoring.ts`, seed score pre-computation,
   offline fallback, pipeline page
4. Lecturer dashboard + review screen with audit logging
5. Results and release gating
6. Admin pages (question bank with live re-scoring, audit log, status)
7. Landing, Architecture, Evaluation pages and polish

---

## Spec

Product spec: `CBT-TQS-PROTOTYPE-SPEC.md`. Scoring logic (§8): pre-process → keyword/synonym K →
Sentence-BERT semantic S (θ = 0.6) → `Max × (0.3·K + 0.7·S)` rounded to 0.5 → TF-IDF integrity
check (≥ 0.80 flags both) → confidence decision (review if `|K−S|>0.40`, uncertain band ±0.10
around θ, possible negation, empty/<10-word/off-topic answer, or integrity flag; else `auto`).
