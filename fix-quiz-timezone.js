#!/usr/bin/env node
/* ============================================================================
 *  fix-quiz-timezone.js
 *  ---------------------------------------------------------------------------
 *  Auto-fixes the quiz date/time (timezone) bug in the LMS frontend.
 *
 *  WHAT IT DOES
 *    1. Creates  src/utils/datetime.js  (local <-> UTC helpers)
 *    2. Patches  pages/teacher/CreateQuiz/index.js  (convert to UTC on save)
 *    3. Patches  pages/teacher/EditQuiz/index.js    (UTC->local prefill + save)
 *
 *  HOW TO RUN
 *    Put this file anywhere inside your project, then:
 *        node fix-quiz-timezone.js
 *
 *  SAFE TO RUN MULTIPLE TIMES (idempotent). A .bak backup of every changed
 *  file is created the first time it is modified.
 * ========================================================================== */

const fs   = require('fs');
const path = require('path');

const C = { g:'\x1b[32m', y:'\x1b[33m', r:'\x1b[31m', b:'\x1b[36m', d:'\x1b[2m', x:'\x1b[0m' };
const ok   = (m) => console.log(`  ${C.g}OK${C.x}    ${m}`);
const skip = (m) => console.log(`  ${C.y}SKIP${C.x}  ${m}`);
const warn = (m) => console.log(`  ${C.r}WARN${C.x}  ${m}`);
const info = (m) => console.log(`  ${C.d}${m}${C.x}`);

console.log(`\n${C.b}LMS  ·  Quiz timezone fix${C.x}\n${C.d}${'-'.repeat(48)}${C.x}`);

// ---------------------------------------------------------------------------
// 1) Locate the frontend files (recursive search, skips node_modules)
// ---------------------------------------------------------------------------
function findFiles(root, predicate, acc = []) {
  let entries;
  try { entries = fs.readdirSync(root, { withFileTypes: true }); } catch { return acc; }
  for (const e of entries) {
    if (['node_modules', '.git', 'build', 'dist', '.next'].includes(e.name)) continue;
    const full = path.join(root, e.name);
    if (e.isDirectory()) findFiles(full, predicate, acc);
    else if (predicate(full)) acc.push(full);
  }
  return acc;
}

const roots = [...new Set([process.cwd(), __dirname])];
const norm  = (p) => p.replace(/\\/g, '/');
const findOne = (suffix) => {
  for (const root of roots) {
    const hit = findFiles(root, (p) => norm(p).endsWith(suffix))[0];
    if (hit) return hit;
  }
  return null;
};

const createQuizPath = findOne('pages/teacher/CreateQuiz/index.js');
const editQuizPath   = findOne('pages/teacher/EditQuiz/index.js');

if (!createQuizPath || !editQuizPath) {
  warn('Could not find CreateQuiz / EditQuiz files.');
  info('Run this script from inside your project folder (the one that');
  info('contains the "lms-frontend" or "src" directory).');
  process.exit(1);
}

// src root = the folder that contains "pages" (…/src/pages/teacher/…)
const srcRoot = createQuizPath.slice(0, norm(createQuizPath).lastIndexOf('/pages/'));
info(`Project found: ${norm(srcRoot)}`);
console.log('');

// ---------------------------------------------------------------------------
// helpers for patching
// ---------------------------------------------------------------------------
function readFile(p)  { return fs.readFileSync(p, 'utf8'); }
function backup(p)    { const bak = p + '.bak'; if (!fs.existsSync(bak)) fs.copyFileSync(p, bak); return bak; }
function eolOf(s)     { return s.includes('\r\n') ? '\r\n' : '\n'; }

// ---------------------------------------------------------------------------
// 2) Create src/utils/datetime.js
// ---------------------------------------------------------------------------
const UTIL_DIR  = path.join(srcRoot, 'utils');
const UTIL_FILE = path.join(UTIL_DIR, 'datetime.js');

const UTIL_LINES = [
  '// src/utils/datetime.js',
  '// Timezone helpers for quiz start/end datetimes.',
  '',
  '// datetime-local value (local wall-clock)  ->  MySQL UTC string',
  '// e.g. "2026-06-21T16:00" (4 PM local) -> "2026-06-21 11:00:00" (UTC)',
  'export const localInputToUTC = (local) => {',
  '  if (!local) return null;',
  "  return new Date(local).toISOString().slice(0, 19).replace('T', ' ');",
  '};',
  '',
  '// API datetime (UTC instant)  ->  datetime-local value (local wall-clock)',
  '// e.g. "2026-06-21T11:00:00.000Z" -> "2026-06-21T16:00" (shows 4 PM)',
  'export const utcToLocalInput = (utc) => {',
  "  if (!utc) return '';",
  '  const d = new Date(utc);',
  "  const pad = (n) => String(n).padStart(2, '0');",
  '  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;',
  '};',
  '',
];

console.log(`${C.b}1. utils/datetime.js${C.x}`);
if (fs.existsSync(UTIL_FILE) && readFile(UTIL_FILE).includes('utcToLocalInput')) {
  skip('Already exists — leaving it untouched.');
} else {
  fs.mkdirSync(UTIL_DIR, { recursive: true });
  fs.writeFileSync(UTIL_FILE, UTIL_LINES.join('\n'));
  ok(`Created ${norm(path.relative(process.cwd(), UTIL_FILE)) || UTIL_FILE}`);
}
console.log('');

// ---------------------------------------------------------------------------
// 3) Patch CreateQuiz/index.js
// ---------------------------------------------------------------------------
console.log(`${C.b}2. CreateQuiz/index.js${C.x}`);
(function patchCreate() {
  let src = readFile(createQuizPath);
  const orig = src;
  const eol = eolOf(src);
  const IMPORT = "import { localInputToUTC } from '../../../utils/datetime';";
  const TOAST  = "import toast from 'react-hot-toast';";

  // a) import
  if (src.includes('utils/datetime')) {
    skip('Import already present.');
  } else if (src.includes(TOAST)) {
    src = src.replace(TOAST, TOAST + eol + IMPORT);
    ok('Added import.');
  } else {
    warn("Could not find the react-hot-toast import to anchor the new import.");
  }

  // b) convert datetimes to UTC on submit (insert after ...form,)
  if (src.includes('localInputToUTC(form.start_datetime)')) {
    skip('Submit conversion already present.');
  } else {
    const re = /(\r?\n([ \t]*)\.\.\.form,)(\r?\n[ \t]*time_limit_mins: parseInt\(form\.time_limit_mins\),)/;
    if (re.test(src)) {
      const repl = `$1${eol}$2start_datetime:  localInputToUTC(form.start_datetime),` +
                   `${eol}$2end_datetime:    localInputToUTC(form.end_datetime),$3`;
      src = src.replace(re, repl);
      ok('Added local→UTC conversion in handleSubmit.');
    } else {
      warn('Could not find the API.post payload block — apply that change manually.');
    }
  }

  if (src !== orig) { const b = backup(createQuizPath); fs.writeFileSync(createQuizPath, src); info(`backup: ${norm(path.basename(b))}`); }
})();
console.log('');

// ---------------------------------------------------------------------------
// 4) Patch EditQuiz/index.js
// ---------------------------------------------------------------------------
console.log(`${C.b}3. EditQuiz/index.js${C.x}`);
(function patchEdit() {
  let src = readFile(editQuizPath);
  const orig = src;
  const eol = eolOf(src);
  const IMPORT = "import { localInputToUTC, utcToLocalInput } from '../../../utils/datetime';";
  const TOAST  = "import toast from 'react-hot-toast';";

  // a) import
  if (src.includes('utils/datetime')) {
    skip('Import already present.');
  } else if (src.includes(TOAST)) {
    src = src.replace(TOAST, TOAST + eol + IMPORT);
    ok('Added import.');
  } else {
    warn('Could not find the react-hot-toast import to anchor the new import.');
  }

  // b) prefill: slice(0,16)  ->  utcToLocalInput(...)
  if (src.includes('utcToLocalInput(q.start_datetime)')) {
    skip('Prefill conversion already present.');
  } else {
    const before = src;
    src = src.replace(/q\.start_datetime\?\.slice\(0,\s*16\)/, 'utcToLocalInput(q.start_datetime)')
             .replace(/q\.end_datetime\?\.slice\(0,\s*16\)/,   'utcToLocalInput(q.end_datetime)');
    if (src !== before) ok('Fixed UTC→local prefill in fetchQuiz.');
    else warn('Could not find the slice(0,16) prefill lines — apply that change manually.');
  }

  // c) saveSettings: send converted datetimes
  if (src.includes('start_datetime: localInputToUTC(form.start_datetime)')) {
    skip('saveSettings conversion already present.');
  } else {
    const re = /await API\.put\(`\/quizzes\/\$\{quizId\}`,\s*form\);/;
    if (re.test(src)) {
      const replacement =
        'await API.put(`/quizzes/${quizId}`, {' + eol +
        '        ...form,' + eol +
        '        start_datetime: localInputToUTC(form.start_datetime),' + eol +
        '        end_datetime:   localInputToUTC(form.end_datetime),' + eol +
        '      });';
      src = src.replace(re, () => replacement); // function form -> no $ interpretation
      ok('Added local→UTC conversion in saveSettings.');
    } else {
      warn('Could not find the saveSettings API.put call — apply that change manually.');
    }
  }

  if (src !== orig) { const b = backup(editQuizPath); fs.writeFileSync(editQuizPath, src); info(`backup: ${norm(path.basename(b))}`); }
})();

// ---------------------------------------------------------------------------
// done
// ---------------------------------------------------------------------------
console.log(`\n${C.d}${'-'.repeat(48)}${C.x}`);
console.log(`${C.g}Done.${C.x} Next steps:`);
console.log(`  ${C.d}1.${C.x} Restart the frontend  (Ctrl+C, then  npm start)`);
console.log(`  ${C.d}2.${C.x} Hard-refresh the browser  (Ctrl+Shift+R)`);
console.log(`  ${C.d}3.${C.x} Create a quiz — the time you set is now the time everyone sees.`);
console.log(`\n${C.d}No changes were needed in db.js or the backend. The quiz open/close`);
console.log(`timing is fixed automatically too. To undo: restore the .bak files.${C.x}\n`);
