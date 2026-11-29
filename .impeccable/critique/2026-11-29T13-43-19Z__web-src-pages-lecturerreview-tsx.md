---
target: LecturerReview review screen
total_score: 17
max_score: 40
na_heuristics: 
p0_count: 2
p1_count: 2
target_identity: "file:/home/dev-aluminate/dev/Scribe/web/src/pages/LecturerReview.tsx"
target_fingerprint: "sha256:8f6165c75a405981430a5a506fefdf969e7d1e37b97f8788b911d2349480be12"
target_path: /home/dev-aluminate/dev/Scribe/web/src/pages/LecturerReview.tsx
timestamp: 2026-11-29T13-43-19Z
slug: web-src-pages-lecturerreview-tsx
---
# Critique — LecturerReview (review screen)

## Design Health Score

| # | Heuristic | Score | Key Issue |
|---|-----------|-------|-----------|
| 1 | Visibility of System Status | 2 | No queue progress ("Q2 of 3, N left"); `Final = —` ambiguous |
| 2 | Match System / Real World | 1 | K/S/θ/source/cache jargon at top level; "Override" tone accusatory |
| 3 | User Control and Freedom | 2 | No undo path surfaced; no confirm before Approve |
| 4 | Consistency and Standards | 2 | Three active/primary idioms (tabs teal underline vs bg-teal buttons vs badge washes) |
| 5 | Error Prevention | 3 | Range + mandatory-comment validation exists; fires only on submit via toast |
| 6 | Recognition Rather Than Recall | 1 | Bare `Q1/Q2` tabs with no reviewed state; source badge forces recall |
| 7 | Flexibility and Efficiency | 1 | No keyboard path, no next-unreviewed flow, no bulk actions |
| 8 | Aesthetic and Minimalist Design | 1 | 7 chips at equal weight (K, S, Suggested, Final, θ, source, Reviewed) |
| 9 | Error Recovery | 2 | Toast-only errors, not near-field, not announced to AT |
| 10 | Help and Documentation | 2 | Advisory strip + plain-English flags good; no override-comment scaffold |
| **Total** | | **17/40** | **Poor** |

## Design Specificity Verdict

Category-interchangeable. The page reads as a generic Tailwind admin CRUD screen — `rounded-lg border border-gray-200 bg-white p-4` repeated 4×, identical `font-semibold text-navy` H2s for candidate answer, model answer, and rubric with no distinction between evidence, authority, and instrument. Header is just `Review {script.id}` with no course, exam number, or queue position. Approving a grade-determining mark looks identical to any SaaS Save button. The one authored element is `StatusBadge` (dot + stamp-like pill); everything around it does not live up to it.

**Deterministic scan:** bundled detector over LecturerReview, LecturerDashboard, CandidateExam, AppShell, StatusBadge returned `[]` (exit 0, 0 findings) on both default and `--scope layout`. No `impeccable-disable` suppressions, no project ignore config. The mechanical layer is clean — the failures are hierarchy, cognitive load, and tone, which no detector can score. No false positives to adjudicate.

## Overall Impression

Functional prototype, not shippable registry UX (mean ≈ 1.7). The system shouts its internals in bold and whispers its reassurance in small gray. The single biggest opportunity: a decision-first panel (Suggested · Final · one plain-English reason · Approve / Set final mark) with everything else behind `Why this suggestion?`.

## What's Working

1. **Honesty preserved.** Advisory strip, blind-marking note, mandatory-comment gate — all non-negotiables intact and a solid base for the premium restyle.
2. **Evidence linkage exists.** Sentence→rubric-point highlighting plus rubric breakdown is the right inspectability mechanism; it needs disclosure hierarchy, not removal.
3. **StatusBadge stamp.** Dot + word with distinct hues is the closest thing to a design-system atom here; extend its language to tabs and confirmations.

## Priority Issues

- **[P0] Pipeline internals at top level violate data-minimisation.** K/S/θ/source (`LecturerReview.tsx:92-99`) plus raw flag dump confront every lecturer. *Fix:* decision-first panel with `Why this suggestion? ▸` disclosure holding K/S/θ/source/flags. *Suggested command:* `$impeccable distill`
- **[P0] High-stakes override has no reassurance or finality design.** Equal-weight Approve/Override, `Why are you overriding?` placeholder, toast-only confirmation. *Fix:* "You have the final say — audit-logged with your comment, changeable by re-override" plus persistent inline receipt replacing the toast. *Suggested command:* `$impeccable harden`
- **[P1] Decision and action separated by scroll.** Suggested/Final sit mid-panel; buttons sit below flags + similarity boxes. *Fix:* sticky decision bar under header/tabs; similarity viewer moves into the flag disclosure. *Suggested command:* `$impeccable layout`
- **[P1] Tabs carry no review state; no queue progress.** Bare IDs, no dots, no "Q2 of 3", no next flow. *Fix:* tablist with per-tab dots + `aria-selected` and Next/Prev. *Suggested command:* `$impeccable layout`
- **[P2] Generic visual world and registry voice missing.** Three warning idioms, repeated gray cards, interrogation-tone copy. *Fix:* reading-type evidence card, single flag idiom, "Set final mark" / "Record reason" voice per DESIGN.md. *Suggested command:* `$impeccable polish`

## Persona Red Flags

**Alex (power lecturer, keyboard-first):** no shortcuts (`A`/`O`, `J`/`K`); must mouse tab → scroll → find buttons per question. No tab done-state forces opening Q1–Q3 one by one. No collapse for K/S/θ noise. Override never moves focus into the mark field; no keyboard submit.

**Jordan (first-time lecturer, anxious about overruling the machine):** `K = 0.62 S = 0.71 θ = 0.6 Scored by cache` reads as "I'm not qualified to disagree." Red `Offline fallback` with no plain-English framing reads as broken system. `Why are you overriding?` with no example freezes comment writing. Vanishing toast leaves doubt the save stuck.

**Sam (keyboard + screen reader):** tabs are plain buttons in a div, not `tablist`/`tab` — SR hears "button Q1, button Q2" with no selected state. Errors surface only via toast, never reaching AT focus. Side-by-side `<pre>` blocks lack heading association; the toggle moves content far below with no focus management.

## Minor Observations

- K/S/Suggested/Final spans lack `tnum`/`tabular-nums` while the system preaches it.
- LecturerReview buttons use raw `px-4 py-2` padding instead of the 40px system buttons — touch sizing is implicit, not guaranteed.
- Global `:focus-visible` emerald outline exists and PrototypeBanner renders ungated including exam view — both good, keep.
- `MatchHighlight` repeats the same sentence twice (highlight + green chip list); dedupe to one link.
- Number input allows typing `99` with no `aria-invalid`/`aria-describedby`.

## Questions to Consider

- What would a confident version of "Set final mark" look like — one that feels like signing a registry, not clicking Save?
- Does the lecturer ever need θ on this screen, or does it belong solely to Admin?
- What is the smallest persistent receipt that would let a lecturer leave the page certain the mark stuck?
