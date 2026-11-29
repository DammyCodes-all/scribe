// Structured Excel (.xlsx/.xls) + CSV parsing into draft questions (best-effort).
// Expected layout (header optional): Section | Question | OptionA | OptionB | OptionC | OptionD | CorrectAnswer | Marks | Type
import type { ExamQuestion } from './examTypes';

export type Cell = string | number | boolean | null | undefined;
export type Row = Cell[];

const OPTION_RE = /^\s*(?:\(?([A-Da-d])[.)\]]\s*|([A-Da-d])\)\s*)(.+)$/;
const ANSWER_RE = /^\s*(?:answer|correct(?:\s*answer)?|key)\s*[:\-]\s*\(?([A-Da-d]|[1-4])\)?\s*$/i;
const NUM_PREFIX_RE = /^\s*(?:\d+[.)]\s*|Q\d+[.)]\s*)/i;
const SECTION_RE = /\bsection\s*[ab]\b[^\n]*/i;

function s(c: Cell): string { return c === null || c === undefined ? '' : String(c).trim(); }

function uid(): string { return `q-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`; }

function letterToIndex(l: string): number {
  const c = l.trim().toUpperCase();
  if (/^[1-4]$/.test(c)) return Number(c) - 1;
  if (c === 'TRUE') return 0;
  if (c === 'FALSE') return 1;
  const i = c.charCodeAt(0) - 'A'.charCodeAt(0);
  return i >= 0 && i < 4 ? i : 0;
}

export function parseExcelQuestions(rows: Row[]): ExamQuestion[] {
  const data = rows.filter((r) => r.some((c) => s(c) !== ''));
  if (data.length === 0) return [];

  // detect + drop a header row
  const first = data[0].map((c) => s(c).toLowerCase());
  const headerIdx = {
    section: findCol(first, ['section']),
    question: findCol(first, ['question', 'text', 'prompt', 'stem']),
    a: findCol(first, ['optiona', 'option a', 'a']),
    b: findCol(first, ['optionb', 'option b', 'b']),
    c: findCol(first, ['optionc', 'option c', 'c']),
    d: findCol(first, ['optiond', 'option d', 'd']),
    answer: findCol(first, ['correctanswer', 'correct answer', 'answer', 'key']),
    marks: findCol(first, ['marks', 'mark', 'points', 'score']),
    type: findCol(first, ['type', 'kind']),
  };
  const hasHeader = headerIdx.question >= 0 || headerIdx.a >= 0 || headerIdx.section >= 0;
  const body = hasHeader ? data.slice(1) : data;

  const out: ExamQuestion[] = [];
  let currentSection: 'A' | 'B' = 'A';

  for (const row of body) {
    const cells = row.map(s);
    // section switch rows / section column
    const secCell = (headerIdx.section >= 0 ? cells[headerIdx.section] : cells.find((c) => /section\s*[ab]\b/i.test(c)) ?? '').toLowerCase();
    if (/section\s*a\b/i.test(secCell)) currentSection = 'A';
    if (/section\s*b\b/i.test(secCell)) currentSection = 'B';
    // standalone section header row
    if (cells.length === 1 || cells.filter(Boolean).length <= 1) {
      const only = cells.find(Boolean) ?? '';
      if (/section\s*a\b/i.test(only)) { currentSection = 'A'; continue; }
      if (/section\s*b\b/i.test(only)) { currentSection = 'B'; continue; }
    }

    let qText = (headerIdx.question >= 0 ? cells[headerIdx.question] : cells[0]) ?? '';
    // robust: if question cell empty, use first non-empty cell that isn't an option / section / answer
    if (!qText.trim()) {
      qText = cells.find((c) => c.trim() !== '' && !OPTION_RE.test(c) && !/section\s*[ab]\b/i.test(c) && !ANSWER_RE.test(c) && !SECTION_RE.test(c)) ?? '';
    }
    qText = qText.replace(NUM_PREFIX_RE, '').trim();
    if (!qText) continue;
    const section: 'A' | 'B' = /section\s*b\b/i.test(secCell) ? 'B' : currentSection;

    const colOpts = headerIdx.a >= 0
      ? [cells[headerIdx.a], cells[headerIdx.b], cells[headerIdx.c], cells[headerIdx.d]].map((x) => x ?? '')
      : [];
    // options also acceptable in later cells
    const inlineOpts = colOpts.length === 4 && colOpts.some(Boolean)
      ? colOpts
      : cells.slice(headerIdx.question >= 0 ? headerIdx.question + 1 : 1, (headerIdx.answer >= 0 ? headerIdx.answer : cells.length)).slice(0, 4);

    const typeRaw = headerIdx.type >= 0 ? cells[headerIdx.type].toLowerCase() : '';
    const marksRaw = headerIdx.marks >= 0 ? Number(cells[headerIdx.marks]) : NaN;
    const answerRaw = headerIdx.answer >= 0 ? cells[headerIdx.answer] : '';

    const hasFour = inlineOpts.length >= 2 && inlineOpts.filter(Boolean).length >= 2 && !/theory|essay/.test(typeRaw);
    if (hasFour || /mcq|multiple|choice/.test(typeRaw)) {
      const options = [...inlineOpts].slice(0, 4); while (options.length < 4) options.push('');
      // normalise "A. x" style options
      const cleaned = options.map((o) => o.replace(/^\s*[A-Da-d][.)\]]\s*/, '').trim());
      out.push({ id: uid(), type: 'mcq', text: qText, marks: Number.isFinite(marksRaw) ? marksRaw : 1, options: cleaned, correctIndex: letterToIndex(answerRaw), section });
    } else {
      out.push({ id: uid(), type: 'theory', text: qText, marks: Number.isFinite(marksRaw) ? marksRaw : 5, modelAnswer: answerRaw || undefined, section });
    }
  }
  return out;
}

function findCol(header: string[], names: string[]): number {
  // exact match first (so "Question" wins over "Question Type"), then substring
  const exact = header.findIndex((h) => names.some((n) => h === n));
  if (exact >= 0) return exact;
  return header.findIndex((h) => names.some((n) => n.length > 1 && h.includes(n)));
}
