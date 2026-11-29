---
name: Scribe
description: Mixed objective + theory CBT with advisory scoring and lecturer review.
colors:
  paper: "#FAFAF9"
  surface: "#FFFFFF"
  slate-tint: "#F2F4F7"
  ink: "#101828"
  ink-2: "#344054"
  muted: "#667085"
  line: "#EAECF0"
  emerald: "#0E7C5B"
  emerald-wash: "#ECFDF3"
  emerald-deep: "#074E37"
typography:
  display:
    fontFamily: "\"Sora\", \"Figtree\", system-ui, sans-serif"
    fontSize: "2.5rem"
    fontWeight: 700
    lineHeight: 1.1
    letterSpacing: "-0.02em"
  headline:
    fontFamily: "\"Sora\", \"Figtree\", system-ui, sans-serif"
    fontSize: "1.75rem"
    fontWeight: 700
    lineHeight: 1.15
    letterSpacing: "-0.02em"
  title:
    fontFamily: "\"Figtree\", \"Inter\", system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 600
    lineHeight: 1.4
  body:
    fontFamily: "\"Figtree\", \"Inter\", system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.55
  label:
    fontFamily: "\"Fira Code\", ui-monospace, monospace"
    fontSize: "0.72rem"
    fontWeight: 500
    lineHeight: 1.4
    letterSpacing: "0.08em"
rounded:
  sm: "8px"
  md: "10px"
  lg: "14px"
spacing:
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "32px"
components:
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.surface}"
    rounded: "{rounded.md}"
    padding: "10px 16px"
  button-primary-hover:
    backgroundColor: "{colors.ink-2}"
    textColor: "{colors.surface}"
    rounded: "{rounded.md}"
    padding: "10px 16px"
  button-accent:
    backgroundColor: "{colors.emerald}"
    textColor: "{colors.surface}"
    rounded: "{rounded.md}"
    padding: "10px 16px"
  button-ghost:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "10px 16px"
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: "20px"
  chip-status:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink-2}"
    rounded: "999px"
    padding: "4px 10px"
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "10px 12px"
---

# Design System: Scribe

## Overview

**Creative North Star: "The Senate Registry"**

Scribe reads as an academic registry, not a dashboard template. One calm paper ground, ink serif titles, tabular numerals, and a single emerald action per surface. The system is quiet on purpose: the exam hall has glare, shared machines, and time pressure, so clarity outranks decoration.

Density is comfortable and predictable across roles. Candidate, lecturer, and admin share one shell, one page-head pattern (eyebrow + serif title + purpose + double rule), and one status language (dot + word). Gold appears only as a 56px rule and dotted receipt stamps — never as fill.

**Key Characteristics:**
- Paper ground (`#FAFAF9`), white surfaces, ink text — no grey washes or gradient fills.
- One forward action per surface in emerald; everything else is ink or quiet outline.
- Receipt-stamp IDs (mono, dotted gold border) and tabular numerals everywhere data appears.
- Progressive disclosure: scoring internals hide behind “Why this suggestion?” unless the task needs them.

## Colors

Two colours only. Ink carries structure; emerald marks the resolved and the one action. Grays are neutrals, never signals.

### Primary
- **Registry Ink** (#101828): page titles, primary buttons, header brand, needs-you states. The voice of the system.
- **Senate Emerald** (#0E7C5B): resolved states and the single forward action per surface (Submit, Review, Release), plus focus rings. Emerald wash (#ECFDF3) with deep text (#074E37) for resolved tints.

### Neutral
- **Paper** (#FAFAF9): app ground.
- **Surface White** (#FFFFFF): cards, header, inputs.
- **Slate Tint** (#F2F4F7): unresolved surfaces, hover states.
- **Ink Secondary** (#344054): secondary text.
- **Muted** (#667085): eyebrows, hints, captions.
- **Hairline** (#EAECF0): borders, dividers, table rules. Receipt stamps use a dotted slate border. The 56px title rule is ink.

### Named Rules (optional, powerful)
**The Two-Colour Rule.** If a third hue appears on any viewport, it is a bug. Status, errors, and flags are carried by ink weight, emerald resolution, and words — never by new colours.
**The One Action Rule.** Emerald appears on exactly one control per viewport — the forward action. Everything else is ink or quiet outline.

## Typography

**Display Font:** Sora (with Figtree/system fallback)
**Body Font:** Figtree (with Inter/system fallback)
**Label/Mono Font:** Fira Code (with system mono fallback)

**Character:** Geometric confidence up top, humanist clarity in the body, technical mono for evidence (IDs, timer, marks).

### Hierarchy
- **Display** (700, 40px/44, -0.02em): landing hero only.
- **Headline** (700, 28px/32 tight): page titles (`registry-title`).
- **Title** (600, 20px/28 sans): card and section titles.
- **Body** (400, 15px/24): prose and controls. Exam theory text never below 16px in the exam view.
- **Label** (500, 12px mono, 0.08em uppercase): eyebrows, table headers, captions, stamps.

### Named Rules (optional)
**The Numbers Are Tabular Rule.** Every mark, timer, percentage, and ID sets `font-variant-numeric: tabular-nums` so columns never jitter.

## Layout

Single centred column, max 1120px, 16px gutters. Page head first: mono eyebrow (role + context), serif H1, one-sentence purpose, double rule (1px hairline + 56px gold). Then one primary work area; secondary context collapses into disclosures.

Rhythm alternates generous (32px section) and tight (8–12px within cards). Exam focus mode condenses the header to exam no + timer + save state and hides role navigation. Tables use 11px uppercase headers and 14px tabular rows with hover paper. At ≤768px the header stacks, cards keep 20px padding, and actions go full-width only under 480px.

## Elevation & Depth

Flat by default. Depth is tonal (paper vs white) plus one hairline, not shadow.

### Shadow Vocabulary (if applicable)
- **Registry** (`box-shadow: 0 1px 2px rgba(16,24,40,.06)`): cards at rest.
- **Lift** (`box-shadow: 0 4px 12px rgba(16,24,40,.08)`): hovered cards, open modals, exam question card.

### Named Rules (optional)
**The Flat-By-Default Rule.** Surfaces are flat at rest. Shadow appears only as a response to state (hover, modal, focus).

## Shapes

Soft registry geometry: cards 14px, controls 10px, stamps and status 999px pill or 8px chip. Borders are 1px hairline; receipt IDs use 1px dotted gold. No clipping, no hard offset shadows, no black boxes.

## Components

### Buttons
- **Shape:** 10px radius, 40px height, 600 weight.
- **Primary:** ink bg, white text, 10/16 padding. Hover deepens to `#1D2939`.
- **Hover / Focus:** emerald focus ring `0 0 0 3px rgba(14,124,91,.25)` on all controls; visible `:focus-visible` outline.
- **Secondary / Ghost / Tertiary (if applicable):** accent emerald for the one forward action; ghost white with hairline border for the rest; destructive is a neutral outline — weight of label carries it.

### Chips (if used)
- **Style:** status is always dot + word, never colour variety. Resolved (auto-accepted, reviewed) = emerald dot; needs-you (needs review, flagged) = ink dot on white or slate tint.
- **State:** selected and unselected never rely on colour alone — dot + word always pair.

### Cards / Containers
- **Corner Style:** 14px.
- **Background:** white on paper.
- **Shadow Strategy:** registry at rest, lift on hover/modal.
- **Border:** 1px hairline.
- **Internal Padding:** 20px.

### Inputs / Fields
- **Style:** white, 1px hairline, 10px radius, 40px min-height.
- **Focus:** emerald border + `0 0 0 3px rgba(14,124,91,.18)` glow.
- **Error / Disabled:** red 12px hint under field; disabled 50% opacity, no shadow.

### Navigation
- **Style:** sticky translucent white header, hairline bottom border. Left: serif `Scribe` + gold dot + mono eyebrow (role + context). Right: scoring dot + word, quiet Reset/Logout. Exam view hides nav to timer + save state only.
- **Mobile:** stacks vertically, keeps scoring status visible, hides eyebrow under 768px.

### Receipt Stamp (signature component)
Mono 13px semibold script ID on white with 1px dotted slate border and 8px radius. Reads as stamped evidence (e.g. `SCR-009`), not as a heading.

## Do's and Don'ts

### Do:
- **Do** show only the job’s data: candidate sees progress + time + words; lecturer sees decision + reason + Approve/Override; internals (K/S/θ/raw sims) hide behind “Why this suggestion?”.
- **Do** keep the prototype strip on every page — slim ink bar, mono 12px, gold left rule.
- **Do** keep advisory language verbatim (“Suggested marks are advisory. Final marks are set by the lecturer.”) and “To be measured during pilot” pills.
- **Do** preserve blind marking (no candidate names in lecturer views) and append-only audit with newest-first filter.

### Don't:
- **Don't** introduce a third hue anywhere — no gold, blue, red, amber, or green beyond the emerald scale. Errors and flags use ink weight + words.
- **Don't** display K/S/θ, cache keys, raw similarities, or audit internals at top level — disclose on demand.
- **Don't** use rainbow fills, gradient text, glass, or heavy shadows to signal status — dot + word only.
- **Don't** invent evaluation numbers, testimonials, or benchmarks — pilot placeholders stay.
- **Don't** remove autosave, power-failure recovery, text-size/contrast controls, or release gating for visual cleanliness.
