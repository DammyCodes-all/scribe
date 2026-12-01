# Scribe (CBT-TQS) — Questions & Answers

Preparation for a panel / supervisor defence. Everything below reflects **what the prototype actually does**; evaluation figures are **not** claimed (placeholders “To be measured during pilot”).

**Project:** Enhancement of the CBT Centre through Integration of Theory Question Support (CBT-TQS) · **App name:** Scribe · **Dept. of Computer Science, Lagos State University, Ojo** · **Supervisor:** Dr. K.A. Sotonwa

---

## A. Background & problem

**Q. What is the project?**
A front-end interactive prototype (plus one small hosted scoring service) showcasing CBT-TQS: a candidate sits a mixed objective + theory exam; theory answers are pre-scored; the lecturer reviews, overrides and releases results. It is **not** the production system.

**Q. What problem does it solve?**
CBT centres mostly handle objective questions; **theory papers are still written and marked on paper**, causing **delayed results, inconsistent marking and fragmented records.** CBT-TQS adds **Theory Question Support** so theory can be CBT-marked with **assisted scoring**.

**Q. What is the core message?**
**The system only *suggests* marks. The lecturer always has the final say.** Scores are **advisory**; they never set a final mark.

**Q. Aim?**
Integrate Theory Question Support into the CBT centre to enable mixed objective + theory exams with assisted, consistent marking, while keeping the lecturer in control.

**Q. Four expected contributions?**
1. One platform for objective + theory assessment. 2. Faster + more consistent marking. 3. Secure storage / auditable records. 4. Broader assessment.

**Q. Is it the production system?**
No. Prototype; **no database, no real auth**; state in React + `localStorage`; every page shows **“Prototype: simulated data and scoring.”**

---

## B. Scoring — the heart of CBT-TQS (spec §8)

**Q. How is a theory answer scored?** Two signals, combined:
- **K (keyword score):** concepts found / concepts required. A concept counts if it or **any synonym** (after pre-processing) appears.
- **S (semantic score):** Sentence-BERT cosine vs each rubric point; point **covered if similarity ≥ θ (default 0.6)**; **S = mark-weighted share of covered points.**
- **Suggested mark = `Max × (0.3·K + 0.7·S)`, rounded to nearest 0.5.** Advisory.

**Q. What pre-processing happens?** Lower-case, strip punctuation, tokenise, remove **stop words**, **light stemming** (-s/-es/-ing/-ed…), **correct typos** from a small dictionary. Pipeline shows before/after.

**Q. Semantic matching details?** The scoring service **splits the answer into sentences**, embeds them, embeds each rubric point (**cached by text hash**), returns per point `{ rubricId, bestSentence, similarity }`. **Model `all-MiniLM-L6-v2`.** **Raw similarities only**; θ/covered/uncertain/S/suggested/flags are **client-side**, so **changing θ re-scores instantly, no extra call.**

**Q. What is θ?** Similarity threshold; **default 0.6**, **tunable per question**; prototype **calibrated seed θ=0.45** (“Increment-4 calibration”) so the 8 seeds land in required statuses. **±0.10 uncertain band** around θ.

**Q. Integrity check?** **TF-IDF cosine** vs every other script for the same question; **≥ 0.80 flags both** (`Flagged: similarity`).

**Q. Confidence decision — when is an answer sent to lecturer review vs provisionally accepted?** Review if any:
- `|K − S| > 0.40`;
- any rubric point similarity within **±0.10 of θ** (uncertain band);
- **possible negation** (covered match has `not/never/no/cannot/without` not in rubric);
- answer **empty / <10 words / off-topic** (K=0 & S=0);
- **integrity flag.**
Otherwise **`auto`** (provisional mark accepted, still overridable). Every flag has a **plain-English reason.**

**Q. Offline behaviour / no network?** Cache first (key: question id + **rubric version** + answer hash); **20 s timeout**; on error → **offline fallback**: stop-word word-overlap vs each rubric point, **covered ≥ 0.5, every point uncertain → always review**, **“Offline fallback”** badge. **Seed scripts use pre-computed scores (`seed-scores.json`, `npm run seed:score`); seed demo works with no service.** `source = sbert | cache | fallback`.

**Q. Correct-but-paraphrased answer?** **Semantic Sentence-BERT** still credits the right rubric points even when **keyword K is low**; `|K−S|>0.40` sends it to review (e.g. SCR-002).

**Q. Negation?** Covered point whose matching sentence adds a negation not in the rubric → **flagged for review.**

**Q. Spelling errors?** Small typo dictionary + light stemming (e.g. SCR-008 auto-accepted).

---

## C. Scoring service (spec §8.1)

**Q. Architecture of scoring?** **Python + FastAPI + `sentence-transformers` `all-MiniLM-L6-v2`** (ONNX/quantised if low memory), **hosted, team-controlled server**; web is **static**. `GET /health`, `POST /score`. Client pings `/health` on load to **wake a sleeping server**.

**Q. Privacy / safety of the service?** **CORS limited to own origin; request size cap; per-IP rate limit; no answer text stored or logged;** answers go **only to a team-controlled server**, **never a third-party AI provider.** No DB.

**Q. Keep-warm?** Free hosts sleep; open the site a few minutes before the defence. **Offline fallback** keeps demo safe.

**Q. Scoring service logs contain no candidate answer text?** Yes — verified.

---

## D. System architecture (spec §6.12)

**Four layers:**
1. **Presentation** — candidate terminal, lecturer dashboard, admin console.
2. **Application** — exam engine (sessions, timer, autosave), auth & roles, REST API (**Flask** in proposed; small hosted service in prototype), objective auto-marking.
3. **Theory Support Module** — pre-processing → keyword/synonym matcher → semantic matcher (SBERT) → rubric scorer → integrity check → confidence decision.
4. **Data** — local **PostgreSQL** + audit log + cloud backup (prototype: **localStorage**).

**Activity flow:** login → exam session → Section A → Section B → submit → objective marking + theory scoring → confidence decision → (confident: provisional / not: lecturer review) → results compiled → release.

**Proposed vs prototype:** Flask on centre's local server vs small hosted Python service; **PostgreSQL vs localStorage**; local network vs public internet.

**Q. Tech stack?** React 18 + Vite + React Router + **Tailwind CSS + shadcn/ui** + Recharts; TypeScript; Vitest. No UI framework beyond Tailwind. Web → Vercel/Netlify. `VITE_SCORING_URL`. Repo `/web` + `/scoring-service`.

---

## E. Roles & exam (spec §4, §6)

**Q. Roles?** **Candidate** (take exam; Section A objective + Section B theory), **Lecturer** (review queue, override, release), **Administrator** (question bank, audit, status; **dedicated `/admin/*` URL, not a visible button**). **Demo login, no real auth.**

**Q. Exam format (CSC 201 CBT-TQS demo / lecturer-created)?** **Section A: 5 MCQs** (1 mark); **Section B: 3 theory** (10 marks each); **30 min**. Lecturer-created exams: **course code, title, start/end, duration**, questions.

**Q. Question types?** **Multiple choice (4 options + correct answer)** + **theory/essay.** Marks; rubric points (sum to max); required keywords + synonyms; θ.

**Q. Lecturer-created exams?** `/lecturer` + `/lecturer/exams/new`: set **course title, course code, start, end, duration**; **bulk upload Excel `.xlsx` / CSV**; **auto-parse** (structured rules); **review + edit + remove + (no question limit)**; **Section A/B**; **publish / save draft**; **active/inactive**; **release.** **Ongoing** = published + start ≤ now ≤ end. Before start **“Exam not open yet”**; after end **“Exam closed”**; student countdown = duration **never past end** (late start cut off).

**Q. Student/candidate finding an exam?** `/candidate` / `/student`: **enter course code**; friendly error if invalid / not open / closed / not published; **exam instructions + Start Exam**; **no answers until lecturer releases.**

**Q. Sample question file?** `sample-exam-csc201.csv` (also supports your own `.xlsx`/`.csv`; `CSC101_Questions_Upload.xlsx` tested).

---

## F. Candidate experience (spec §6.2–6.4)

**Q. Exam interface features?** Candidate exam number (`LASU/DEMO/001`), **countdown**, **Saved ✓**, **navigator** (answered/unanswered/current), Section A radio + prev/next, Section B **plain-text** + **live word counter**, **autosave every 5 s + on 1 s pause** (`Saving…`→`Saved ✓ hh:mm:ss`), **adjustable text size (A−/A/A+)** + **high-contrast**, **responsive**, **practice mode** (unscored), **demo timer 30/5 min**.

**Q. Power failure?** **Simulate power failure** → 3 s **“Power lost”** → reload → **restore answers + remaining time** → **“Session recovered. No answers lost.”** + audit `autosave recovery`.

**Q. Submission?** Confirmation modal (answered/unanswered counts); **answers locked**; receipt **`SCR-009`** timestamp; **objective immediate; theory “Pending lecturer review.”**; **See how your answers are scored** → `/pipeline`. **Timer expiry auto-submits.** **On submit, candidate logs out.** (Note: in the *existing CBT-TQS* flow, objective shows immediately; in the *new exam* flow, nothing is shown until release.)

**Q. Scoring pipeline page?** `/pipeline`, one theory answer at a time (Q1–Q3 + script selector); **6 animated steps** with real intermediates; **“Scored by SBERT service” / “Offline fallback”** badge; suggested formula substituted; integrity; confidence rules; footer note.

---

## G. Lecturer (spec §6.6–6.8)

**Q. Blind marking?** **No candidate names anywhere;** anonymous **Script ID.** Only **your** candidate run / published exams.

**Q. Dashboard?** Summary + **ongoing exam** banner + **Create Exam**; status badges **Auto-accepted / Needs review / Flagged: similarity / Reviewed**; **suggested advisory.**

**Q. Review screen?** Q1–Q3 tabs; **two-column** answer | model answer + rubric; rubric **covered green / missed red**; **matching sentence highlighted green**; K/S/suggested/flag (plain English); similarity **side-by-side**; **Approve** or **Override (0–max + mandatory comment)**; **Reviewed when all 3 theory reviewed**; every approve/override → **audit.**

**Q. Results?** **total /35, %, grade A≥70 B≥60 C≥50 D≥45 E≥40 F<40;** bar chart; mean/highest/lowest/pass; **Release disabled (“N answers still need review”) until every flagged/review-needed answer reviewed;** success + `results released` + **lock**; **candidate view only after release.** (Note: “remove `/lecturer` clutter” requests removed the on-page `N answers still need review` note; **release gating itself remains.**)

**Q. Audit log?** Append-only; **no edit/delete**; filter; newest first; actions: `login`, `exam start`, `autosave recovery`, `submission`, `auto-score`, `flag raised`, `approve`, `override` (+comment), `results released`, `question edited`, `demo reset`, (logout, exam edits). 

---

## H. Admin / question bank (spec §6.9–6.11)

**Q. Question bank?** List objective + theory; **Add/Edit theory**; rubric (sum to max); keywords + synonyms; **θ default 0.6 tunable**; **θ re-scores instantly**; **rubric/keyword change re-scores that question's scripts (service + progress; cache invalidated by rubric version)**; `question edited` audit; **delete confirm.** (Note: `/admin/*` dedicated URL.)

**Q. System status?** Simulated cards + pulsing dot: local server, PostgreSQL, scoring service, backup, UPS. **“simulated.”**

**Q. Reset demo?** Restores seed; clears `localStorage`; `demo reset`. (UI button removed in a later iteration; `resetDemo()` retained.)

---

## I. Evaluation (honesty; spec §6.13)

**Q. What are your results / QWK / MAE / SUS?** **Not claimed.** Evaluation is a **planned pilot**; value column = **“To be measured during pilot.”** **No fabricated numbers.** Criteria: **agreement with lecturer (Pearson, QWK, MAE, RMSE), review workload (% flagged, override rate), efficiency (marking time, turnaround), reliability (stress test, power-loss recovery), integrity (flag rate copied vs paraphrased), usability (SUS), cost (marking hours, printing).** **TAM** (usefulness + ease of use).

**Q. How do you know it works?** **Definition of Done** + **tests**: `npm test` (Vitest, incl. **8/8 seed calibration**), `npm run build`, **`seed:score`**, `npm audit`, Docker; **end-to-end browser** walkthrough; **no answer text in scoring logs**; release gating; power recovery; offline.

---

## J. Proposed system vs prototype (limitations & non-goals; spec §11)

**Q. Limitations of this prototype?** No real auth; no real DB; localStorage; simulated admin status; seed data; **prototype banner**; no fabricated evals; offline fallback may send to review; best-effort **structured** question parsing; **`.docx`/`.xlsx`(not `.doc`/`.xls`)**; no on-device model; no rich-text/diagrams/equations/handwriting; no remote proctoring; single institution; not production.

**Q. Non-goals?** Real auth, real DB, on-device inference, rich text, diagram/equation input, handwriting, remote proctoring, payment, multi-institution.

**Q. Proposed production?** **Flask + local PostgreSQL + cloud backup + audit + local network**, scoring service on **centre's own server**, real auth, etc.

---

## K. Likely panel questions (and crisp answers)

**“Isn’t auto-marking unfair / can AI mark theory?”** It only **suggests**; **lecturer reviews + overrides with comment + releases**; **integrity + confidence** route doubt to human; **no answers until release**; advisory banner.

**“How accurate / validated is the scoring?”** Real deterministic K + real Sentence-BERT S + rubric + θ + integrity; **not yet validated against pilot lecturer marks** — **QWK/MAE/SUS to be measured during pilot**; calibration vs 8 seeds.

**“What if the scoring service is down?”** **Offline fallback** + cached seed + “Waking…” + always review; demo never breaks.

**“What about cheating/copying?”** **TF-IDF integrity** flags ≥0.80 (copied vs paraphrased tested); **blind marking**.

**“Privacy?”** No third-party AI; no answer logging; CORS; rate limit; team-controlled; no real PII (anonymous SCR IDs).

**“Why Sentence-BERT MiniLM?”** small, fast, runs server-side; **no device download**; cosine semantic match; `all-MiniLM-L6-v2`.

**“Why θ=0.6 default / 0.45 seed?”** 0.6 per Chapter 3; **calibrated** to land seeds; tunable; ±0.10 uncertain → review.

**“Why 0.3 K + 0.7 S?”** keyword precision + semantic recall; **spec**; transparent + inspectable; rounded 0.5.

**“What still needs pilot work?”** calibration/θ, **empirical evaluation** (agreement/QWK/MAE/SUS/reliability/cost/TAM), `.doc`, real auth/DB/production, keep-warm, **code-splitting** (chunk-size warning), pnpm vs npm.

---

## L. How to run / build / deploy

```sh
cd web && npm install && npm run dev     # :5173   (Windows PowerShell: npm.cmd; no && on PS5.1)
cd scoring-service && .venv\Scripts\uvicorn app:app --port 8000   # :8000
npm run build      # tsc + vite build
npm test           # vitest
npm run seed:score # precompute seed-scores.json
```
- **Web → Vercel/Netlify** static; `VITE_SCORING_URL`. **Scoring → Hugging Face Spaces / Render / Railway** (Docker; **not Vercel serverless**); CORS. **Repo `/web` + `/scoring-service`.**

---

*This Q&A is generated from the spec + implemented app; no evaluation results are asserted.*
