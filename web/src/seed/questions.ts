import type { Question } from '../types';


export const CALIBRATED_THETA = 0.45; // Increment-4 calibration so the 8 seed scripts land in spec status
export const COURSE = 'CSC 201: Computer Fundamentals';

// ---------------------------------------------------------------------------
// Section A — 5 MCQs, 1 mark each (spec §9; builder writes options)
// ---------------------------------------------------------------------------
export const SECTION_A: Question[] = [
  {
    id: 'Q-A1', course: COURSE, type: 'mcq', marks: 1,
    text: 'What is the primary function of the CPU?',
    options: ['Store data permanently', 'Perform calculations and execute instructions', 'Display output on a screen', 'Supply electrical power'],
    correctIndex: 1,
  },
  {
    id: 'Q-A2', course: COURSE, type: 'mcq', marks: 1,
    text: 'Which statement correctly contrasts RAM and ROM?',
    options: ['RAM is permanent; ROM is volatile', 'RAM is volatile; ROM is non-volatile', 'Both are volatile', 'Both are non-volatile'],
    correctIndex: 1,
  },
  {
    id: 'Q-A3', course: COURSE, type: 'mcq', marks: 1,
    text: 'What is the binary representation of the decimal number 10?',
    options: ['1000', '1010', '1100', '1001'],
    correctIndex: 1,
  },
  {
    id: 'Q-A4', course: COURSE, type: 'mcq', marks: 1,
    text: 'What is the main purpose of an operating system?',
    options: ['Manage hardware and provide services to programs', 'Create documents', 'Connect to the internet only', 'Compile source code only'],
    correctIndex: 1,
  },
  {
    id: 'Q-A5', course: COURSE, type: 'mcq', marks: 1,
    text: 'What is a database?',
    options: ['A collection of organised data managed by a DBMS', 'A single plain text file', 'A web browser', 'A type of CPU'],
    correctIndex: 1,
  },
];

// ---------------------------------------------------------------------------
// Section B — 3 theory questions, 10 marks each (spec §9)
// ---------------------------------------------------------------------------
export const SECTION_B: Question[] = [
  {
    id: 'Q-B1', course: COURSE, type: 'theory', marks: 10,
    text: 'Differentiate between a compiler and an interpreter.',
    modelAnswer:
      'A compiler translates the whole source code program into machine code before execution, producing an executable; compiled programs generally run faster. ' +
      'An interpreter translates and executes the source code line by line; interpreters make debugging easier and report errors immediately.',
    rubric: [
      { id: 'Q-B1-r1', text: 'Compiler translates the whole program before execution.', marks: 3 },
      { id: 'Q-B1-r2', text: 'Interpreter translates and executes line by line.', marks: 3 },
      { id: 'Q-B1-r3', text: 'Compiled programs generally run faster / produce an executable.', marks: 2 },
      { id: 'Q-B1-r4', text: 'Interpreters make debugging easier or report errors immediately.', marks: 2 },
    ],
    keywords: [
      { concept: 'compiler', synonyms: [] },
      { concept: 'interpreter', synonyms: [] },
      { concept: 'source code', synonyms: ['program', 'code'] },
      { concept: 'translate', synonyms: ['convert'] },
      { concept: 'execute', synonyms: ['run'] },
    ],
    theta: CALIBRATED_THETA,
  },
  {
    id: 'Q-B2', course: COURSE, type: 'theory', marks: 10,
    text: 'What is database normalisation? State two of its benefits.',
    modelAnswer:
      'Database normalisation is organising data into tables to reduce redundancy. Benefits include improving data integrity and consistency, ' +
      'avoiding update, insert and delete anomalies, and making the database easier to maintain.',
    rubric: [
      { id: 'Q-B2-r1', text: 'Organising data into tables to reduce redundancy.', marks: 4 },
      { id: 'Q-B2-r2', text: 'Improves data integrity and consistency.', marks: 2 },
      { id: 'Q-B2-r3', text: 'Avoids update, insert and delete anomalies.', marks: 2 },
      { id: 'Q-B2-r4', text: 'Makes the database easier to maintain.', marks: 2 },
    ],
    keywords: [
      { concept: 'redundancy', synonyms: ['duplication', 'repetition'] },
      { concept: 'tables', synonyms: [] },
      { concept: 'integrity', synonyms: ['consistency', 'accuracy'] },
      { concept: 'anomalies', synonyms: ['anomaly', 'errors'] },
    ],
    theta: CALIBRATED_THETA,
  },
  {
    id: 'Q-B3', course: COURSE, type: 'theory', marks: 10,
    text: 'Explain the role of an operating system.',
    modelAnswer:
      'An operating system manages hardware resources, provides a user interface, manages files and memory, and runs and schedules applications/processes.',
    rubric: [
      { id: 'Q-B3-r1', text: 'Manages hardware resources.', marks: 3 },
      { id: 'Q-B3-r2', text: 'Provides a user interface.', marks: 3 },
      { id: 'Q-B3-r3', text: 'Manages files and memory.', marks: 2 },
      { id: 'Q-B3-r4', text: 'Runs and schedules applications/processes.', marks: 2 },
    ],
    keywords: [
      { concept: 'hardware', synonyms: [] },
      { concept: 'resources', synonyms: [] },
      { concept: 'interface', synonyms: [] },
      { concept: 'memory', synonyms: [] },
      { concept: 'process', synonyms: ['task', 'program'] },
    ],
    theta: CALIBRATED_THETA,
  },
];

export const SEED_QUESTIONS: Question[] = [...SECTION_A, ...SECTION_B];
export const THEORY_QUESTIONS = SECTION_B;
export const OBJECTIVE_QUESTIONS = SECTION_A;
