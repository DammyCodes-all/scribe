# Scribe — Build Plan

**Project name:** **Scribe** (CBT-TQS prototype — *Enhancement of the CBT Centre through Integration of Theory Question Support*)
**Repo:** `C:\Users\USER\Desktop\Scribe` · `/web` (React app, `scribe-web`) + `/scoring-service` (FastAPI, `Scribe Scoring Service`)
**Spec:** `CBT-TQS-PROTOTYPE-SPEC.md` (all section references `§` point to it)

---

## 1. Vision & core message

A front-end interactive prototype (plus one small hosted scoring service) that showcases the full
CBT-TQS workflow to the supervisor and panel. **Not** the production system.

> **The system only *suggests* marks. The lecturer always has the final say.**

- No database, no full backend. All state is React state persisted to `localStorage`.
- Scoring is **real logic**: deterministic keyword matching + **Sentence-BERT** semantic matching.
  Scores are **advisory only**; they never set a final mark.
- The demo must never break in front of the panel: seed scripts use **pre-computed scores**
  (cached JSON); live scoring **falls back** to a simple offline method if the scoring service is
  asleep or unreachable.
- Every page shows a persistent banner: **"Prototype: simulated data and scoring."**
- Evaluation figures (QWK, MAE, SUS, …) **are never faked** — placeholders **"To be measured
  during pilot."**

### Non-goals (§11)
Real authentication, a real database, on-device model inference, rich-text answers, diagram or
equation input, handwriting recognition, remote proctoring, payment, multi-institution support.

---

## 2. Stack (§3)

| Layer | Choice |
|---|---|
| Web | React 18 + Vite, React Router, Tailwind CSS, TypeScript |
| Charts | Recharts (or plain SVG) |
| UI | No framework beyond Tailwind; small custom components |
| Web hosting | Vercel / Netlify (static site) |
| Scoring | Python + FastAPI + `sentence-transformers` `all-MiniLM-L6-v2` (ONNX/quantised if low memory) |
| Scoring hosting | Hugging Face Spaces (free) preferred; Render / Railway alternatives; **not** Vercel serverless; runs on team-controlled server |
| Config | `VITE_SCORING_URL`; `ALLOWED_ORIGINS`; `HF_TOKEN` optional |
| Repo | `/web` + `/scoring-service` (`app.py`, `requirements.txt`, `Dockerfile`) |
| Cache | `localStorage`, keyed by hash of (question id, rubric version, answer text) |

**Environment here:** Node 22 + npm 10 (`npm.cmd` on PowerShell; PowerShell 5.1 has no `&&`),
Python 3.13 + `py`, CPU-only PyTorch. **Keep both servers running** (Vite `:5173`, uvicorn `:8000`).

---

## 3. Conventions

- **Scoring in one pure module** `web/src/scoring.ts` (easy to explain and test; no side effects).
- **Types** in `web/src/types.ts` mirroring the data model (§4).
- **Persistence:** single `localStorage` key; debounced writes; `Reset demo` clears + re-seeds.
- **Audit log is append-only** (no edit/delete UI); every state-changing action writes an entry.
- **No candidate names anywhere** in lecturer views (blind marking).
- **No answer text in scoring-service logs**; CORS to own origin; request size cap; per-IP rate limit.
- **Suggested marks advisory**; strip: *"Suggested marks are advisory. Final marks are set by the lecturer."*
- **Prototype banner** on every page; **"To be measured during pilot"** for all evaluation values.
- **Design (§10):** navy `#1E3A5F` primary, teal `#2A9D8F` accent, light-grey backgrounds, amber/red
  only for status; Inter or system sans; large readable text in exam view; top nav (project name,
  role switcher, Reset demo); max width ~1200px; fully responsive; exam + review work at tablet width.
- Reusable components: **StatusBadge, StatCard, Modal, Toast, DataTable, Tooltip, ProgressStepper**.
- Empty/edge states: no scripts, results not yet released, empty answer.

### Roles (§4, demo login, no real auth)
- **Candidate** — take exam (Section A objective + Section B theory)
- **Lecturer** — review queue, override marks, release results
- **Administrator** — manage question bank, view audit log, system status
- **Role switcher** in header to jump between roles without logging out.

### Routes (§5)
```
/                         Landing
/demo                     Role selector
/candidate                Exam instructions + practice mode
/candidate/exam           Exam interface
/candidate/submitted      Submission confirmation
/pipeline                 Scoring pipeline animation (after submission; reachable from lecturer)
/lecturer                 Dashboard
/lecturer/review/:scriptId  Review screen
/lecturer/results         Results and release
/admin/questions          Question bank
/admin/audit              Audit log
/admin/status             System status
/architecture             Architecture and activity flow
/evaluation               Evaluation plan
```

---

## 4. Data model (§7, mock, in-memory + localStorage)

```ts
Question  { id, course, type: "mcq" | "theory", text, marks,
            options?, correctIndex?,
            modelAnswer?, rubric?: {id, text, marks}[],
            keywords?: {concept, synonyms: string[]}[], theta?: number }
Script    { id, examNo?, answers: {[questionId]: string | number},
            submittedAt, status: "auto" | "review" | "flagged" | "reviewed" }
Score     { scriptId, questionId, K, S, suggested, final?, flags: string[],
            points: {rubricId, bestSentence, similarity, covered, uncertain}[],
            source: "sbert" | "cache" | "fallback", reviewed, comment? }
AuditLog  { id, ts, role, action, target, detail }
```

---

## 5. Scoring (§8, single pure module `scoring.ts` + hosted service §8.1)

1. **Pre-process:** lower-case, strip punctuation, tokenise, remove stop words, light stemming
   (strip `-s`, `-ing`, `-ed`, …), correct typos from a small dictionary. Show before/after.
2. **K (keyword score):** `K = concepts found / concepts required`. A concept is found if the
   concept or **any synonym** (after stemming) appears.
3. **S (semantic score):** scoring service splits the answer into sentences and returns, per rubric
   point, the best-matching sentence + cosine similarity (Sentence-BERT). Point **covered** if
   `similarity ≥ θ` (default **0.6**). **`S = sum(marks of covered points) / max mark`.**
4. **Suggested mark:** **`Max × (0.3·K + 0.7·S)`, rounded to nearest 0.5.**
5. **Integrity check:** TF-IDF vectors over all scripts for the same question; cosine **≥ 0.80
   flags both** scripts (`Flagged: similarity`).
6. **Confidence decision:** send to **review** if any hold; every flag stores a plain-English reason:
   - `|K − S| > 0.40`
   - any rubric point's similarity within **±0.10 of θ** (uncertain band)
   - **possible negation:** a covered point's matching sentence contains a negation word
     (`not`, `never`, `no`, `cannot`, `without`) that the rubric point does not
   - answer **empty**, **under 10 words**, or **off-topic** (`K = 0 and S = 0`)
   - **integrity flag** raised
   Otherwise status **`auto`** (provisional mark accepted, still overridable).

### 5.1 Scoring service (§8.1)
- **`GET /health`** → `{ "status": "ok", "model": "all-MiniLM-L6-v2" }`; client pings on load to wake a sleeping server.
- **`POST /score`** `{ questionId, rubricVersion, rubric: [{id,text,marks}], answer }` → per point `{ rubricId, bestSentence, similarity }`.
- Split answer into sentences; embed sentences; embed rubric points **cached in memory by text hash**; return **raw similarities only**.
- **Division of work:** θ, covered/uncertain, S, suggested mark and flags are computed **in the client**; changing **θ** in admin updates scores instantly with **no extra call**.
- **Client:** cache first (key = question id + rubric version + answer hash); then service; **"Waking the scoring service, this can take up to a minute on first use."**; on error or **20 s timeout** → **offline fallback**:
  stop-word-stripped **word overlap** against each rubric point, covered if **overlap ≥ 0.5**, **every point uncertain** → **always review**; **"Offline fallback"** badge. `source = sbert | cache | fallback`.
- **Calibration:** θ starts **0.6** (Chapter 3), tuned so the **8 seed scripts land in §9 statuses** — the **Increment 4 calibration** step.
- **Seed:** similarities pre-computed once by **`npm run seed:score`** → `seed-scores.json`; seed demo works with **no service**. Only **`SCR-009`** (live candidate) and **rubric edits** call the service. Rubric edits **invalidate cache** by rubric-version hash.
- **Privacy/safety:** CORS own origin; request size cap; per-IP rate limit; **no answer text stored or logged**; answers go **only to a team-controlled server**, never a third-party AI provider.
- **Keep-warm:** open the site a few minutes before the defence (free hosts sleep).

---

## 6. Seed data (§9)

- **Course:** CSC 201: Computer Fundamentals.
- **Section A — 5 MCQs** (1 mark each): CPU function; RAM vs ROM; binary of 10; purpose of an operating system; definition of a database. (Builder writes options.)
- **Section B — 3 theory questions, 10 marks each:**
  1. *Differentiate between a compiler and an interpreter.*
     Rubric: (3) compiler translates whole program before execution; (3) interpreter translates + executes line by line; (2) compiled runs faster / produces executable; (2) interpreters make debugging easier / report errors immediately.
     Keywords: compiler; interpreter; source code (program, code); translate (convert); execute (run).
  2. *What is database normalisation? State two of its benefits.*
     Rubric: (4) organising data into tables to reduce redundancy; (2) improves data integrity + consistency; (2) avoids update/insert/delete anomalies; (2) makes the database easier to maintain.
     Keywords: redundancy (duplication, repetition); tables; integrity (consistency, accuracy); anomalies (anomaly, errors).
  3. *Explain the role of an operating system.*
     Rubric: (3) manages hardware resources; (3) provides a user interface; (2) manages files + memory; (2) runs + schedules applications/processes.
     Keywords: hardware; resources; interface; memory; process (task, program).
- **Scripts:** 8 pre-submitted `SCR-001`…`SCR-008` + live candidate `SCR-009`. Answers written to produce these outcomes through the real scoring logic; objective scores vary **2–5**.

| Script | Profile | Expected status |
|---|---|---|
| SCR-001 | Strong, well-worded; objective 5/5 | Auto-accepted |
| SCR-002 | Correct ideas, heavily paraphrased (low keyword) | Needs review |
| SCR-003 | Keyword stuffing, little real explanation | Needs review (K and S disagree) |
| SCR-004 | Near-identical to SCR-005 on Q1 + Q3 | Flagged: similarity |
| SCR-005 | Near-identical to SCR-004 | Flagged: similarity |
| SCR-006 | Q2 left empty; others decent | Needs review |
| SCR-007 | Weak and partly off-topic | Needs review |
| SCR-008 | Good, a few spelling errors (tests spell correction) | Auto-accepted |

Status badges (§6.6): `Auto-accepted` (green), `Needs review` (amber), `Flagged: similarity` (red), `Reviewed` (blue).

---

## 7. Build order & phases

### Phase 0 — Scaffold *(done)*
- Repo layout `/web` + `/scoring-service`; Vite + React 18 + TS + Router + Tailwind + Recharts; FastAPI `app.py` + `requirements.txt` + `Dockerfile`.
- All dependencies installed; **`npm run build` clean**; **`npm run dev`** works; **uvicorn `/health`** works; model loads; **`npm audit` 0 vulnerabilities**; `.gitignore`, README, `.env.example`s, `scoring.ts` + `types.ts` scaffolds, `npm run seed:score` placeholder.
- **Persistent prototype banner** wired; navy/teal palette + Inter; max-width layout.
- **Acceptance:** `npm install && npm run dev`; `npm run build`; scoring service boots; `/health` ok.

### Phase 1 — Project setup, routing, layout, seed data, localStorage, Reset demo *(§12.1)*
- `<BrowserRouter>`, all 13 routes, shared layout (top nav + persistent banner + role switcher + Reset demo).
- Reusable components: StatusBadge, StatCard, Modal, Toast, DataTable, Tooltip, ProgressStepper.
- **Seed data** (§6); load → state; persist to `localStorage`; **Reset demo** clears + re-seeds + `demo reset` audit entry.
- Candidate exam number `LASU/DEMO/001`; demo-login roles (`/demo`, `/`).
- **Acceptance:** every route renders; reload restores state; Reset demo restores seed; `login`/`demo reset` audit entries; banner everywhere; no names in lecturer views.

### Phase 2 — Candidate exam *(§12.2, §6.2–6.4)*
- **`/candidate`:** course `CSC 201: Computer Fundamentals`, 30 min, Section A 5 MCQs + Section B 3 theory ×10; **practice mode** (one-question typing box + word counter, not scored); **demo timer** 30 min (default) / 5 min; Start Exam; `exam start` audit.
- **`/candidate/exam`:** header (`LASU/DEMO/001`, **countdown timer**, **Saved ✓**); **question navigator** (numbered, colour-coded answered/unanswered/current); Section A MCQ radio + prev/next; Section B theory + marks + plain `<textarea>` + **live word counter** + **"Saved ✓ hh:mm:ss"**; **autosave** every **5 s** + on **1 s typing pause**, `Saving…`→`Saved ✓`; **accessibility** (A−/A/A+ text size, high-contrast toggle); **Simulate power failure** (3 s "Power lost" overlay → reload → restore timer + answers → toast "Session recovered. No answers lost." + `autosave recovery` audit); **timer expiry auto-submits**; **Submit** modal (answered/unanswered counts) → lock answers → `/candidate/submitted` + `submission` audit.
- **`/candidate/submitted`:** confirmation + timestamped **receipt** (script id e.g. `SCR-009`); **objective score immediate**; **theory "Pending lecturer review."**; **See how your answers are scored** → `/pipeline`.
- **Acceptance:** autosave + recovery; expiry auto-submit; locked answers; counts; accessibility toggles; tablet width.

### Phase 3 — Scoring service + `scoring.ts` + seed scores + offline fallback + pipeline *(§12.3, §8, §6.5)*
- Finish **`scoring.ts`** (pure §5) + tests; stop-word list, typo dictionary, light stemming.
- Implement **`POST /score`** in `app.py` (load `all-MiniLM-L6-v2` once; sentence split; embed; rubric cache by text hash; CORS/size/rate-limit; **no answer logging**); CPU-only torch; Dockerfile; deploy.
- **`npm run seed:score`** → `seed-scores.json`; verify **§9 statuses** for SCR-001…SCR-008; **calibrate θ** (Increment 4); bake cached scores.
- **Offline fallback** + `source` badge; **"Waking…"** message; 20 s timeout; `cache`/`sbert`/`fallback`; `/health` ping on load; `VITE_SCORING_URL`.
- **`/pipeline`:** animated step-by-step, **one theory answer at a time** (Q1–Q3 selector); expandable real intermediate values:
  1. **Pre-processing** (before/after; lower-case, tokenise, stop words, stemming, typo fix)
  2. **Keyword + synonym matching** (required concepts, found green / missing red; **K = found/required**)
  3. **Semantic matching (Sentence-BERT)** (per rubric point: best sentence, cosine, θ, covered; **S = mark-weighted share**; **"Scored by SBERT service"** vs **"Offline fallback"** badge)
  4. **Rubric scoring** (**`Suggested mark = Max × (0.3·K + 0.7·S)`, rounded to 0.5, numbers substituted**)
  5. **Integrity check** (TF-IDF cosine vs every other script for the question; highest match + script id)
  6. **Confidence decision** (each rule pass/fail; **Provisional mark accepted** / **Sent to lecturer review** + reason)
  Footer note (§6.5): SBERT `all-MiniLM-L6-v2` on hosted service; no device model; in proposed system runs on centre's server; **scores remain advisory.**
- **`auto-score`** + **`flag raised`** audit entries.
- **Acceptance (§13):** paraphrased correct answer earns right credit; negation flagged; offline + asleep service → seed works + live scored by fallback + review; **no answer text in service logs**; θ change re-scores instantly.

### Phase 4 — Lecturer dashboard + review + audit *(§12.4, §6.6–6.7)*
- **`/lecturer`:** summary cards (total, auto-accepted, needs review, flagged, reviewed); table (anonymous script id, objective /5, theory suggested /30, status badge, action; **no names**); filters by status; sort by id/score; info strip; empty state; reachable `/pipeline`.
- **`/lecturer/review/:scriptId`:** Q1–Q3 tabs; **two-column** candidate answer (left) / model answer + rubric (right); rubric points highlighted (covered green / missed red); **matching sentence in answer highlighted green**; panel (K, S, suggested, plain-English flag reason; similarity flag → link to matching script side-by-side); **Approve suggested mark** / **Override** (numeric 0–max, **mandatory comment**); saving marks question **Reviewed**; **status `Reviewed` when all 3 theory questions reviewed** (auto-accepted can be opened + overridden); every approve/override → **audit** (`approve` / `override` + comment).
- **`approve`/`override`** audit; admin-parity re-scoring reuses `scoring.ts`.
- **Acceptance:** full review path; override gated on comment; status transitions; audit entries; no names.

### Phase 5 — Results + release gating *(§12.5, §6.8)*
- **`/lecturer/results`:** table (script id, objective /5, theory /30, **total /35**, percentage, **grade**: A≥70, B≥60, C≥50, D≥45, E≥40, F<40); **bar chart** score distribution by grade; **summary stats** (mean, highest, lowest, pass rate); empty + not-yet-released states.
- **Release results:** **disabled with tooltip ("N answers still need review")** until every flagged / review-needed answer is **reviewed**; on release → success banner + **`results released`** audit + **lock table**; **candidate "view result" only after release**.
- **Acceptance:** release disabled until all flagged/review-needed reviewed; no fabricated stats; grade boundaries exact.

### Phase 6 — Admin *(§12.6, §6.9–6.11)*
- **`/admin/questions`:** list (objective + theory; type, marks, course); **Add/Edit theory** (question text, max mark, model answer, **rubric points** each text+marks **summing to max**, **required keywords + comma-separated synonyms**, **θ default 0.6 tunable**); persist + **used immediately**; **θ change re-scores instantly in browser**; **rubric/keyword change re-scores that question's scripts** (call scoring service + progress indicator; **cache invalidated by rubric-version hash**); every change **`question edited`** audit; **Delete with confirmation**.
- **`/admin/audit`:** table (timestamp, role, action, target, detail); filter by action; **newest first**; **no edit/delete**; logged actions: `login`, `exam start`, `autosave recovery`, `submission`, `auto-score`, `flag raised`, `approve`, `override` (+comment), `results released`, `question edited`, `demo reset`.
- **`/admin/status`:** static cards + **pulsing dot**: Local server (online), PostgreSQL (connected), Scoring service (idle), Last cloud backup (today 03:00, "syncs when online"), UPS/power backup (standby); **labelled "simulated."**
- **Acceptance:** editing rubric **visibly changes suggested marks**; rubric marks sum validated; audit immutable; status cards.

### Phase 7 — Landing + Architecture + Evaluation + polish *(§12.7, §6.1, §6.12–6.13)*
- **`/`:** hero (title, one-sentence problem, **Launch Demo**); problem (CBT centres mostly objective; theory paper + paper marking → delayed results, inconsistent marking, fragmented records); **aim + 4 contributions** (one platform, faster + more consistent marking, secure storage, broader assessment); **feature cards** (question bank + rubrics, autosave + recovery, assisted scoring, lecturer review queue, integrity check, audit log); **team + supervisor**; links to Architecture + Evaluation.
- **`/architecture`:** **four-layer diagram** (SVG/CSS + arrows): Presentation; Application (exam engine sessions/timer/autosave, auth + roles, REST API Flask, objective auto-marking); **Theory Support Module** (pre-processing → keyword/synonym → semantic SBERT → rubric scorer → integrity → confidence decision); Data (local PostgreSQL, audit log, cloud backup). **Activity flow:** login → exam session → Section A → Section B → submit → objective marking + theory scoring → confidence decision → (confident: provisional / not: lecturer review) → results compiled → release. **Proposed vs prototype** table (Flask on centre's local server vs small hosted Python service; PostgreSQL vs localStorage; local network vs public internet).
- **`/evaluation`:** planned criteria + **"To be measured during pilot"** in value column: agreement with lecturer (**Pearson, QWK, MAE, RMSE**); review workload (% flagged, override rate); efficiency (marking time, turnaround); reliability (stress test, recovery after power loss); integrity (flag rate on copied vs paraphrased); usability (**SUS**); cost (marking hours, printing). Note on **Technology Acceptance Model** (usefulness + ease of use).
- **Polish:** responsive; a11y; empty states; toasts; reset; keep banner + no fabricated evals.

---

## 8. Component & module plan

**UI components:** `PrototypeBanner`, `AppShell`, `TopNav`, `RoleSwitcher`, `ResetDemoButton`, `StatusBadge`, `StatCard`, `Modal`, `Toast`, `DataTable`, `Tooltip`, `ProgressStepper`, `QuestionNavigator`, `TextSizeControl`, `HighContrastToggle`, `WordCounter`, `RubricEditor`, `KeywordEditor`, `ScorePanel`, `HighlightedAnswer`, `FourLayerDiagram`, `ActivityFlow`, `GradeBadge`, `ChartBar`.
**Web modules:** `scoring.ts` (pure), `types.ts`, `seed/` (questions + scripts + `seed-scores.json`), `storage.ts` (localStorage + reset), `audit.ts`, `scoring-cache.ts`, `scoring-client.ts` (service + fallback + cache), `api.ts`.
**Scoring service:** `app.py`, `scoring_sbert.py`, `requirements.txt`, `Dockerfile`, `.env.example`.

---

## 9. Cross-cutting

- **Accessibility:** keyboard nav, focus, ARIA, adjustable text size, high-contrast, readable exam text, tablet width.
- **Resilience:** autosave + power-failure recovery; offline scoring fallback; cached seed scores; keep-warm; never break in front of panel.
- **Privacy:** blind marking; no names in lecturer views; no answer text in service logs; CORS own origin; size cap; rate limit; team-controlled server only.
- **Honesty:** no fabricated evaluation numbers; placeholders "To be measured during pilot"; suggested-vs-final distinction; prototype banner; advisory notice; plain-English flag reasons.
- **Audit:** append-only; comprehensive actions; newest first; filterable.

---

## 10. Testing & verification

- **Unit:** `scoring.ts` (pre-process, K, S, suggested rounding, θ, uncertain band, negation, integrity, confidence rules, offline fallback) — pure functions, table-driven from §9.
- **Calibration test:** 8 seed scripts → expected statuses (§9).
- **Integration:** `POST /score` vs known embeddings; `GET /health`; fallback on timeout/error; cache key invalidation on rubric-version change.
- **Build:** `npm run build` clean; `npm run dev`; `npm run seed:score`; `npm audit` 0 vulns; `docker build` scoring service; FastAPI boots.
- **Manual / panel runbook:** walk **Definition of Done** below; verify no network + asleep service; verify no answer text in logs.

### Definition of Done (§13 checklist)
- [ ] Full demo path end to end: candidate exam → submit → pipeline → switch to lecturer → review flagged → **override with comment** → review all → **release results** → **audit log** entries.
- [ ] **Power-failure** simulation restores answers + remaining time.
- [ ] Editing a rubric in admin **visibly changes suggested marks**.
- [ ] Network off / scoring service asleep: **seed demo fully works**; live answer scored by **offline fallback** + sent to review.
- [ ] Correct but **heavily paraphrased** answer earns credit on right rubric points; **negated** rubric point **flagged**.
- [ ] **Scoring service logs contain no candidate answer text.**
- [ ] **Release disabled until all flagged + review-needed answered reviewed.**
- [ ] **Prototype banner on every page; no fabricated evaluation numbers.**
- [ ] `npm install && npm run dev`; `npm run build` cleanly.

---

## 11. Deploy

- **Web:** static `web/dist/` → Vercel / Netlify; set `VITE_SCORING_URL`; no backend.
- **Scoring:** `scoring-service/Dockerfile` → Hugging Face Spaces / Render / Railway; port `8000`; `ALLOWED_ORIGINS`; pre-download model; `HF_TOKEN` optional; CPU-only torch; ONNX/quantised on low memory; keep-warm. Proposed system runs on the **CBT centre's own server**.
- **Reset demo** + seed assets shipped; cached `seed-scores.json`.

---

## 12. Suggested sequencing & milestones

1. **M0 Scaffold** *(done)* — repo, deps, verified build + server.
2. **M1 Walking skeleton** — routing + layout + banner + seed + localStorage + Reset demo (Phase 1).
3. **M2 Candidate** — exam, timer, navigator, autosave, power-failure, submit, submitted (Phase 2).
4. **M3 Scoring** — service + `scoring.ts` + seed scores + offline fallback + pipeline; calibrate θ to §9 (Phase 3). *"Increment 4 calibration."*
5. **M4 Lecturer** — dashboard + review + audit (Phase 4).
6. **M5 Release** — results + grading + release gating (Phase 5).
7. **M6 Admin** — question bank live re-scoring + audit + status (Phase 6).
8. **M7 Polish** — landing + architecture + evaluation + a11y/responsive + panel runbook (Phase 7).
9. **M8 Definition-of-Done sweep** (§10) + deploy.

**Order note:** scoring (M3) must land before lecturer review (M4) consumes `Score`s; seed scores let M4/M5/M6 demo before the live service is deployed; offline fallback keeps the panel demo safe throughout.

---

## 13. Naming

Project: **Scribe**. `web` package `scribe-web`; scoring service `Scribe Scoring Service`; Docker `scribe-scoring`.
Folder renameable; app display name "Scribe". Underlying spec remains **CBT-TQS** (CBT-TQS-PROTOTYPE-SPEC.md).

---

## 14. Status

**Phases 1-7 implemented.** 
pm test = 29 passing (scoring unit + **8/8 seed calibration** + app smoke). 
pm run build clean. End-to-end verified in a real browser (Playwright): 14/14 routes + persistent banner + no console errors; full DoD path; power-failure recovery; **offline fallback** (service stopped); **rubric + keyword re-scoring**; **theta re-scoring**; release gating; audit; reset demo; **no answer text in scoring-service logs**.

**Calibration:** seed questions shipped at calibrated **theta = 0.45**; DEFAULT_THETA = 0.6 for new questions. seed-scores.json generated by 
pm run seed:score.

**Bug fixed during E2E:** updateQuestion triggered escoringFor before stateRef updated, so re-scoring used the old rubric; now passes the updated question.

**Run:** cd web && npm install && npm run dev (PowerShell: 
pm.cmd; no && on PS5.1); scoring cd scoring-service && .venv\Scripts\uvicorn app:app --port 8000. 
pm test. 
pm run seed:score. 
pm run build.