// Bulk upload helper. Extract questions from PDF, Word (.docx), Excel (.xlsx) or CSV.
// PDF/DOCX -> text -> parse; Excel -> rows -> parse; CSV -> rows -> parse. Binary .doc unsupported.

import * as pdfjsLib from 'pdfjs-dist';
import mammoth from 'mammoth';
import readXlsxFile from 'read-excel-file/browser';
import type { ExamQuestion } from './examTypes';
import { parseQuestionsFromText } from './parseQuestions';
import { parseExcelQuestions, type Row } from './excelParse';

try {
  (pdfjsLib as unknown as { GlobalWorkerOptions: { workerSrc: string } }).GlobalWorkerOptions.workerSrc = new URL(
    'pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url,
  ).toString();
} catch { /* ignore */ }

function isExcel(name: string): boolean { return /\.xlsx$/i.test(name); }
function isCsv(name: string): boolean { return /\.csv$/i.test(name); }

// minimal CSV -> rows (handles quoted cells)
function parseCsv(text: string): Row[] {
  const rows: Row[] = [];
  let cur: string[] = []; let cell = ''; let inQ = false;
  const s = text.replace(/\r/g, '');
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (inQ) {
      if (ch === '"') { if (s[i + 1] === '"') { cell += '"'; i++; } else inQ = false; }
      else cell += ch;
    } else if (ch === '"') inQ = true;
    else if (ch === ',') { cur.push(cell); cell = ''; }
    else if (ch === '\n') { cur.push(cell); rows.push(cur); cur = []; cell = ''; }
    else cell += ch;
  }
  if (cell !== '' || cur.length) { cur.push(cell); rows.push(cur); }
  return rows.filter((r) => r.some((c) => (c ?? '').toString().trim() !== ''));
}

/** Raw text extraction (PDF / DOCX / plain). */
export async function extractTextFromFile(file: File): Promise<string> {
  const name = file.name.toLowerCase();
  const buf = await file.arrayBuffer();
  if (name.endsWith('.pdf')) {
    const doc = await pdfjsLib.getDocument({ data: buf.slice(0) }).promise;
    let text = '';
    for (let p = 1; p <= doc.numPages; p++) {
      const page = await doc.getPage(p);
      const content = await page.getTextContent();
      text += content.items.map((it) => ('str' in it ? it.str : '')).join(' ') + '\n\n';
    }
    return text.trim();
  }
  if (name.endsWith('.docx')) { const r = await mammoth.extractRawText({ arrayBuffer: buf }); return (r.value || '').trim(); }
  if (name.endsWith('.doc')) throw new Error('Binary .doc is not supported in the browser. Save as .docx, PDF, Excel or CSV.');
  return new TextDecoder().decode(buf).trim();
}

/** Detect + extract draft questions from any supported file. */
export async function extractQuestionsFromFile(file: File): Promise<ExamQuestion[]> {
  const name = file.name.toLowerCase();
  if (isExcel(name)) { const sheets = await readXlsxFile(file); const rows = ((sheets[0]?.data ?? sheets) ?? []) as unknown as Row[]; return parseExcelQuestions(Array.isArray(rows) ? rows : []); }
  if (isCsv(name)) { const rows = parseCsv(await file.text()); return parseExcelQuestions(rows); }
  const text = await extractTextFromFile(file); return parseQuestionsFromText(text);
}
