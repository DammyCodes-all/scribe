# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Candidate** — LASU CSC 201 exam taker in a CBT centre or demo room. Time-pressured, low-bandwidth, shared machines. Job: answer Section A (5 MCQ) + Section B (3 theory × 10) in 30 min (5 min demo), with autosave, recovery, timer, and accessibility controls. Demo exam number `LASU/DEMO/001`.
- **Lecturer** — reviews theory scripts, approves or overrides suggested marks with mandatory comment, releases results. Needs trust: blind marking (no candidate names), plain-English flag reasons, inspectable scoring, append-only audit. Only `SCR-009` / candidate-submitted script matters in live demo; seed scripts `SCR-001…SCR-008` exist to prove calibration.
- **Administrator** — manages question bank (theory text, max mark, model answer, rubric points summing to max, keywords + synonyms, θ tunable), views audit log (newest first, no edit/delete), checks system status (labelled simulated).
- **Panel / supervisor** — defence evaluator (Dr. K.A. Sotonwa + panel). Job: run the full DoD path end-to-end without breakage: candidate → submit → pipeline → lecturer review → override with comment → release → audit, including power-failure recovery and offline fallback.

## Product Purpose

Demonstrate mixed objective + theory CBT (CBT-TQS prototype) where theory answers get real pre-scored suggestions (deterministic keyword + Sentence-BERT semantic), but the lecturer always has the final say.

Success means a presenter can walk the whole loop live, the audience understands advisory-vs-final in one sentence, and the demo never breaks (cached seed scores, offline fallback, keep-warm, autosave + power recovery).

## Positioning

The system only *suggests* marks. The lecturer always has the final say — versus auto-grading tools that present machine marks as final.

Mechanism a neighbour could not copy without doing the work: pure `scoring.ts` (K + S → `Max × (0.3·K + 0.7·S)` rounded to 0.5, θ confidence + TF-IDF integrity check), Sentence-BERT service returning raw similarities only, one-theory-answer-at-a-time inspectable pipeline, blind marking + append-only audit.

## Operating Context

- Prototype, not production. No database, no real auth. React state persisted to `localStorage`; demo login via role switcher (`/login`, `/demo` → `/login`); Reset demo clears + re-seeds + writes `demo reset` audit.
- Proposed vs prototype: proposed runs Flask on centre's local server + local PostgreSQL + local network; prototype runs static web (Vercel/Netlify) + small hosted FastAPI Sentence-BERT service (`all-MiniLM-L6-v2`), CORS locked to own origin, no answer text logged.
- Exam ritual: instructions + practice mode (one-question typing box + word counter, not scored) → timed exam (header: exam no, countdown, Saved ✓; navigator colour-coded; Section A radio + prev/next; Section B plain textarea + live word counter) → submit modal (answered/unanswered counts, locks answers) → receipt (`SCR-009`, objective immediate, theory pending) → pipeline link.
- Lecturer ritual: dashboard (ongoing exam banner + Create Exam, advisory strip) → review `:scriptId` (Q1–Q3 tabs, candidate answer left / model + rubric right, K/S/suggested/final/θ/source badge, flag reasons, approve / override 0–max + mandatory comment) → results (objective /5, theory /30, total /35, %, grade A≥70 B≥60 C≥50 D≥45 E≥40 F<40, bar chart, mean/highest/lowest/pass rate) → release gated until all flagged/review-needed reviewed → lock table → candidate view only after release.
- Admin ritual: question list → add/edit theory (rubric marks must sum to max) → re-scores instantly in browser, rubric-version hash invalidates cache → audit → status.
- Scoring service: `GET /health`, `POST /score` (rubric embed cache by text hash), client cache-first keyed by (question, rubric version, answer hash), 20 s timeout → offline fallback (stop-word overlap ≥ 0.5, every point uncertain → always review), θ default 0.6, seed questions calibrated at 0.45.

## Capabilities and Constraints

- Routes: `/` `/login` `/candidate` `/candidate/exam` `/candidate/submitted` `/pipeline` `/lecturer` `/lecturer/exams` `/lecturer/exams/new` `/lecturer/exams/new/review` `/student` `/lecturer/review/:scriptId` `/lecturer/results` `/admin/questions` `/admin/audit` `/admin/status` `/architecture` `/evaluation`. Max width ~1200px, fully responsive, exam + review work at tablet width.
- Must preserve (functional, non-negotiable): persistent Prototype banner on every page; advisory strip language; blind marking (no names in lecturer views); append-only audit with actions `login, exam start, autosave recovery, submission, auto-score, flag raised, approve, override (+comment), results released, question edited, demo reset`; release gating with tooltip until all review-needed resolved; grade boundaries exact; rounding to 0.5; θ/uncertain-band/negation/empty/<10-word/off-topic/integrity confidence rules; text-size + high-contrast toggles; autosave every 5 s + 1 s pause + power-failure restore; offline seed demo with no service; no answer text in service logs.
- Must not fabricate: evaluation figures (QWK, MAE, SUS, …) stay as To be measured during pilot.
- Tech: React 18 + Vite + React Router + Tailwind CSS + Recharts, TypeScript. `npm run dev` :5173, scoring :8000, `npm test` 29 passing (incl. 8/8 seed calibration), `npm run build` clean. Scoring logic lives in single pure `web/src/scoring.ts`.
- Non-goals: real auth, real DB, on-device inference, rich-text/diagram/equation/handwriting input, proctoring, payment, multi-institution.
- Open decisions (confirmed this round): scope = all roles equally, one shared visual world; visual world = open (full rebrand authorised, see Brand Commitments); delivery = design system first (PRODUCT.md + DESIGN.md tokens + rebuilt core components, then migrate pages).

## Brand Commitments

- Name: **Scribe**. Underlying spec **CBT-TQS**. Owner: Dept. of Computer Science, Lagos State University, Ojo. Supervisor: Dr. K.A. Sotonwa.
- Voice: honest prototype — advisory, not authoritative. Never claim production readiness or measured evaluation.
- Visual: user authorised a full rebrand. Prior navy `#1E3A5F` + teal `#2A9D8F` + Inter are incumbent evidence only, not binding. New palette, type, and brand expression may be proposed from scratch. Honesty UI (banner, advisory strips, simulated labels) must be restyled, never removed.

## Evidence on Hand

- Live code: `web/src/App.tsx` (13 routes), `web/src/pages/` (Landing, RoleSelect, CandidateExam, CandidateSubmitted, Pipeline, LecturerDashboard, LecturerReview, LecturerResults, AdminQuestions, AdminAudit, AdminStatus, Architecture, Evaluation, Student, CreateExam…), `web/src/components/` (AppShell, PrototypeBanner, StatusBadge, StatCard, Modal, Toast, DataTable, Tooltip, ProgressStepper… + `ui/` shadcn primitives), `web/src/scoring.ts`, `web/src/seed/` + `seed-scores.json`, `web/src/store.tsx`, `web/src/storage.ts`.
- Seed course CSC 201: Computer Fundamentals; Section A 5 MCQs; Section B 3 theory (compiler vs interpreter; normalisation; OS role) with rubrics, keywords, θ.
- Scripts `SCR-001…SCR-008` mapping to Auto / Needs review / Flagged statuses + live `SCR-009`; integrity pair `SCR-004/005`.
- No testimonials, benchmarks, or measured evals to reuse — must not invent any.

## Product Principles

1. Lecturer decides, machine suggests — every suggestion ships with its reason and an override path.
2. Honesty over polish — prototype labelling, advisory language, and pilot placeholders survive any visual upgrade.
3. Resilient in the exam hall — autosave, recovery, offline fallback, and tablet legibility come before decoration.
4. Blind, fair, auditable — anonymity, plain-English flags, and append-only history are product features, not footnotes.
5. Explainable scoring — any mark can be traced K → S → suggested → confidence in one inspectable path.
6. Show only what the job needs — progressive disclosure per role; hide internals (θ, K/S, cache keys, raw similarities) unless the task requires them. Candidate sees progress + time + words, not scoring math. Lecturer sees decision + reason + action, not pipeline internals unless expanded.

## Accessibility & Inclusion

- Required: keyboard nav + focus visible, ARIA for timer/navigator/tabs/modals, adjustable text size (12–28px), high-contrast toggle, large readable exam text, tablet-width operability.
- Exam hall reality: shared machines, glare, low vision, intermittent power/network — clarity and recovery beat density.
