// Best-effort parser: turn extracted PDF/DOCX text into draft questions for review + edit.
// Auto-deduces questions; tracks Section A vs Section B (headers in the PDF). Review screen
// groups by section with a header. Arbitrary layouts can't be guaranteed — review + edit fixes.

import type { ExamQuestion } from './examTypes';

function uid(): string { return `q-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`; }

const OPTION_RE = /^\s*(?:\(?([A-Da-d])[.)\]]\s*|([A-Da-d])\)\s*)(.+)$/;
const ANSWER_RE = /^\s*(?:answer|correct(?:\s*answer)?|key)\s*[:\-]\s*\(?([A-Da-d]|[1-4])\)?\s*$/i;
const MARKS_RE = /\((\d+)\s*marks?\)|\[(\d+)\s*marks?\]/i;
const NUM_PREFIX_RE = /^\s*(?:\d+[.)]\s*|Q\d+[.)]\s*)/i;
const MODEL_ANSWER_RE = /^\s*(?:model\s*answer|marking\s*scheme|solution|answer)\s*[:\-]\s*(.+)$/i;
const SECTION_A_RE = /\bsection\s*a\b/i;
const SECTION_B_RE = /\bsection\s*b\b/i;
const SECTION_RE = /\bsection\s*[ab]\b[^\n]*/i;

function letterToIndex(l: string): number {
  const c = l.trim().toUpperCase();
  if (/^[1-4]$/.test(c)) return Number(c) - 1;
  return c.charCodeAt(0) - 'A'.charCodeAt(0);
}

export function parseQuestionsFromText(text: string): ExamQuestion[] {
  const cleaned = text.replace(/\r/g, '');
  const out: ExamQuestion[] = [];
  let currentSection: 'A' | 'B' = 'A';

  // Split into blocks on blank lines; but process section headers inline too.
  // Normalise section header lines onto their own block.
  const normalised = cleaned.replace(/\n?\s*(section\s*[ab]\b[^\n]*)/gi, (_m, h) => `\n\n${h}\n\n`);
  const blocks = normalised.split(/\n\s*\n+/).map((b) => b.trim()).filter(Boolean);

  for (const block of blocks) {
    // section switches
    if (SECTION_A_RE.test(block) && !OPTION_RE.test(block.split('\n')[1] ?? '')) {
      currentSection = 'A';
      // if the header is alone, skip; otherwise strip header line and continue parsing rest
      const rest = block.replace(SECTION_RE, '').trim();
      if (!rest) continue;
      parseBlock(rest, currentSection, out);
      continue;
    }
    if (SECTION_B_RE.test(block)) {
      currentSection = 'B';
      const rest = block.replace(SECTION_RE, '').trim();
      if (!rest) continue;
      parseBlock(rest, currentSection, out);
      continue;
    }
    // A lone marking-scheme block belongs to the previous theory question —
    // keep the model answer with its question so SBERT can score against it.
    const last = out[out.length - 1];
    if (last && !last.modelAnswer && MODEL_ANSWER_RE.test(block)) {
      const extra = block.split('\n').map((l) => {
        const m = l.match(MODEL_ANSWER_RE);
        return m ? m[1].trim() : l.trim();
      }).filter(Boolean).join(' ');
      // single letters/digits belong to MCQ keys ("Answer: B"), not model answers
      if (extra.length > 2) { last.modelAnswer = extra; continue; }
    }
    parseBlock(block, currentSection, out);
  }
  return out;
}

function parseBlock(block: string, section: 'A' | 'B', out: ExamQuestion[]): void {
  const lines = block.split('\n').map((l) => l.trim()).filter(Boolean).filter((l) => !SECTION_RE.test(l));
  if (lines.length === 0) return;

  const optLines = lines.filter((l) => OPTION_RE.test(l));
  const answerLine = lines.find((l) => ANSWER_RE.test(l));
  const bodyLines = lines.filter((l) => !OPTION_RE.test(l) && !ANSWER_RE.test(l));

  let questionText = bodyLines.join(' ').replace(NUM_PREFIX_RE, '').trim();
  const marksMatch = questionText.match(MARKS_RE);
  const marks = marksMatch ? Number(marksMatch[1] ?? marksMatch[2]) : (optLines.length >= 4 ? 1 : 5);
  questionText = questionText.replace(MARKS_RE, '').trim();

  if (optLines.length >= 2) {
    const options = optLines.map((l) => l.replace(OPTION_RE, '$3').trim()).slice(0, 4);
    while (options.length < 4) options.push('');
    let correctIndex = 0;
    if (answerLine) correctIndex = letterToIndex(answerLine.replace(ANSWER_RE, '$1').trim());
    if (correctIndex < 0 || correctIndex > 3) correctIndex = 0;
    out.push({ id: uid(), type: 'mcq', text: questionText, marks, options, correctIndex, section });
  } else if (questionText) {
    // A model answer written inside the same block belongs to scoring, not the stem.
    const modelBits = bodyLines
      .filter((l) => MODEL_ANSWER_RE.test(l))
      .map((l) => (l.match(MODEL_ANSWER_RE)?.[1] ?? '').trim())
      .filter(Boolean);
    if (modelBits.length > 0) {
      questionText = bodyLines
        .filter((l) => !MODEL_ANSWER_RE.test(l))
        .join(' ')
        .replace(NUM_PREFIX_RE, '')
        .trim();
    }
    if (!questionText) return;
    out.push({ id: uid(), type: 'theory', text: questionText, marks: Number.isFinite(marks) ? marks : 5, modelAnswer: modelBits.length > 0 ? modelBits.join(' ') : undefined, section });
  }
}
