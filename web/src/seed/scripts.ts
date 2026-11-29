import type { Script } from '../types';

// ---------------------------------------------------------------------------
// 8 pre-submitted seed scripts (spec §9). Answers are authored so that running
// them through the REAL scoring logic yields the listed statuses. Objective
// scores vary between 2 and 5. Status is recomputed by the store.
// Only SCR-004 / SCR-005 share near-identical text (on Q1 + Q3); every other
// script is distinctly worded so TF-IDF integrity does not false-flag.
// ---------------------------------------------------------------------------

const A = ['Q-A1', 'Q-A2', 'Q-A3', 'Q-A4', 'Q-A5'];
const B1 = 'Q-B1'; const B2 = 'Q-B2'; const B3 = 'Q-B3';

function obj(score: number): Record<string, number> {
  const out: Record<string, number> = {};
  A.forEach((id, i) => { out[id] = i < score ? 1 : 0; });
  return out;
}

function theory(b1: string, b2: string, b3: string) {
  return { [B1]: b1, [B2]: b2, [B3]: b3 };
}

const ts = (d: string) => `2026-11-${d}T09:00:00.000Z`;

// --- SCR-001 strong (own phrasing) ------------------------------------------
const S1_Q1 =
  'A compiler translates the whole source code into machine code before execution. ' +
  'It produces an executable. Compiled programs generally run faster. ' +
  'An interpreter translates and executes source code line by line. ' +
  'It makes debugging easier. It reports errors immediately.';
const S1_Q2 =
  'Database normalisation is organising data into tables to reduce redundancy. ' +
  'It improves data integrity and consistency. ' +
  'It avoids update, insert and delete anomalies. ' +
  'It makes the database easier to maintain.';
const S1_Q3 =
  'An operating system manages hardware resources. ' +
  'It provides a user interface. ' +
  'It manages files and memory. ' +
  'It runs and schedules applications and processes.';

// --- SCR-006 decent but distinct --------------------------------------------
const S6_Q1 =
  'A compiler turns the entire written program into machine code ahead of time so it can run quickly, ' +
  'while an interpreter reads and carries out each instruction one line at a time, reporting a fault as soon as it reaches it.';
const S6_Q3 =
  'The operating system sits between you and the hardware, sharing out the processor and memory. ' +
  'It keeps track of files. It offers a way to interact. It starts and time-shares the programs you run.';

// --- SCR-008 good + spelling errors (distinct phrasing) ----------------------
const S8_Q1 =
  'A complier tranlsates teh entire source code progam into machine code before running. ' +
  'It produces an executable. Compiled code usually runs faster. ' +
  'An interpretor tranlsates and executes each line of source code in turn. ' +
  'It helps debugging. It reports errors straight away.';
const S8_Q2 =
  'Normalisaiton means arranging informaiton in separate tables to reduce redundent repetition. ' +
  'It improves integrety and accuracy. ' +
  'It prevents update, insert and delete anomolies. ' +
  'It makes the databse simpler to maintain.';
const S8_Q3 =
  'The operating system coordinates hardwar resorces. ' +
  'It gives a user interface. ' +
  'It manages files and memmory. ' +
  'It starts and schdules running processes.';

// --- SCR-004 / SCR-005 shared near-identical copy on Q1 + Q3 ----------------
const COPY_Q1 =
  'A compiler converts the full source program into machine code in advance so it runs quickly, producing an executable file. ' +
  'An interpreter converts and runs the source one line at a time, so mistakes are caught immediately and debugging is simpler.';
const COPY_Q3 =
  'The operating system controls the hardware, allocates resources such as memory, provides an interface for the user, ' +
  'organises files, and launches and schedules programs to run.';

export const SEED_SCRIPTS: Script[] = [
  { id: 'SCR-001', examNo: 'LASU/DEMO/001', submittedAt: ts('20'), status: 'auto',
    answers: { ...obj(5), ...theory(S1_Q1, S1_Q2, S1_Q3) } },

  { id: 'SCR-002', examNo: 'LASU/DEMO/002', submittedAt: ts('20'), status: 'review',
    answers: { ...obj(4), ...theory(
      'One approach reads your entire written program and turns it into a runnable form in advance so it executes quickly, ' +
        'while the other reads your instructions one at a time and carries each one out immediately, which makes it easier to spot mistakes as you go.',
      'It means arranging your information in separate well-formed groups so that the same fact is not stored in more than one place; ' +
        'this keeps records accurate, removes update problems, and means changes only have to be made once.',
      'The core piece of software acts as the middle layer between you and the machine: it coordinates all the equipment, ' +
        'gives you a way to interact, keeps track of where files live and how memory is used, and starts and time-shares your running programs.',
    ) } },

  { id: 'SCR-003', examNo: 'LASU/DEMO/003', submittedAt: ts('20'), status: 'review',
    answers: { ...obj(3), ...theory(
      'compiler compiler interpreter source code source code program code translate translate convert execute execute run run compiler interpreter translate execute source code program code run',
      'redundancy tables integrity anomalies redundancy tables integrity anomalies redundancy tables integrity anomalies benefits normalisation tables redundancy integrity anomalies',
      'hardware resources interface memory process hardware resources interface memory process task program hardware resources interface memory process',
    ) } },

  { id: 'SCR-004', examNo: 'LASU/DEMO/004', submittedAt: ts('21'), status: 'flagged',
    answers: { ...obj(4), ...theory(
      COPY_Q1,
      'Normalisation splits data into separate tables linked by keys, which cuts down duplicated information and helps keep values correct.',
      COPY_Q3,
    ) } },

  { id: 'SCR-005', examNo: 'LASU/DEMO/005', submittedAt: ts('21'), status: 'flagged',
    answers: { ...obj(3), ...theory(
      COPY_Q1,
      'It is a technique for organising a database into tables to remove repeated data, improving reliability and simplifying updates.',
      COPY_Q3,
    ) } },

  { id: 'SCR-006', examNo: 'LASU/DEMO/006', submittedAt: ts('22'), status: 'review',
    answers: { ...obj(4), ...theory(S6_Q1, '', S6_Q3) } },

  { id: 'SCR-007', examNo: 'LASU/DEMO/007', submittedAt: ts('22'), status: 'review',
    answers: { ...obj(2), ...theory(
      'I think computers turn things into other things and run code but I am not sure which is which honestly.',
      'Normalisation is something about computers and data maybe tables but I do not remember the benefits exactly.',
      'The operating system is the thing on the computer that lets you use it I think it opens apps.',
    ) } },

  { id: 'SCR-008', examNo: 'LASU/DEMO/008', submittedAt: ts('23'), status: 'auto',
    answers: { ...obj(5), ...theory(S8_Q1, S8_Q2, S8_Q3) } },
];

export const CANDIDATE_SCRIPT_ID = 'SCR-009';
