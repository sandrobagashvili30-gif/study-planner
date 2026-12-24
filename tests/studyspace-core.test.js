const test = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const {
  buildExamTasks,
  localDateString,
  makeRecallCard,
  nextReviewInterval,
  parseLocalDate,
  splitNotesIntoStatements,
} = require('../studyspace-core.js');

test('local date helpers round-trip calendar dates without UTC conversion', () => {
  const date = parseLocalDate('2025-02-09');
  assert.equal(date.getFullYear(), 2025);
  assert.equal(date.getMonth(), 1);
  assert.equal(date.getDate(), 9);
  assert.equal(localDateString(date), '2025-02-09');
});

test('note splitting handles bullets and punctuation and ignores short fragments', () => {
  const notes = [
    '- Mitochondria produce energy for the cell.',
    'Short.',
    '2) The cell membrane controls what enters and leaves.',
  ].join('\n');

  assert.deepEqual(splitNotesIntoStatements(notes), [
    'Mitochondria produce energy for the cell.',
    'The cell membrane controls what enters and leaves.',
  ]);
});

test('definition notes generate a term question with the definition as the answer', () => {
  assert.deepEqual(
    makeRecallCard('The cell membrane is a barrier that controls what enters the cell.', 'Biology'),
    {
      subject: 'Biology',
      question: 'What is cell membrane?',
      answer: 'a barrier that controls what enters the cell.',
    },
  );
});

test('non-definition notes generate a fill-in card for a key term', () => {
  assert.deepEqual(
    makeRecallCard('Mitochondria produce energy for the cell.', 'Biology'),
    {
      subject: 'Biology',
      question: 'Fill in the missing key term: _____ produce energy for the cell.',
      answer: 'Mitochondria',
    },
  );
});

test('exam runway creates dated checkpoints and handles an exam today', () => {
  const plan = buildExamTasks('History', '2025-01-08', '2025-01-01');
  assert.equal(plan.daysUntil, 7);
  assert.deepEqual(plan.tasks.map(({ dueDate }) => dueDate), [
    '2025-01-01',
    '2025-01-05',
    '2025-01-07',
  ]);
  assert.match(plan.tasks[0].topic, /Map the topics/);
  assert.match(plan.tasks[1].topic, /Recall the toughest/);
  assert.match(plan.tasks[2].topic, /timed practice/);

  const today = buildExamTasks('History', '2025-01-01', '2025-01-01');
  assert.equal(today.daysUntil, 0);
  assert.equal(today.tasks.length, 1);
  assert.match(today.tasks[0].topic, /Quick recall/);
  assert.equal(buildExamTasks('History', '2024-12-31', '2025-01-01'), null);
});

test('exam runway advances calendar dates across the fall DST transition', () => {
  const corePath = require.resolve('../studyspace-core.js');
  const output = execFileSync(process.execPath, ['-e', `
    const { buildExamTasks } = require(${JSON.stringify(corePath)});
    const plan = buildExamTasks('History', '2025-11-05', '2025-11-01');
    process.stdout.write(JSON.stringify(plan.tasks.map(({ dueDate }) => dueDate)));
  `], {
    encoding: 'utf8',
    env: { ...process.env, TZ: 'America/New_York' },
  });

  assert.deepEqual(JSON.parse(output), ['2025-11-01', '2025-11-03', '2025-11-04']);
});

test('review scheduling resets missed cards, grows successful intervals, and caps them', () => {
  assert.equal(nextReviewInterval('good', 0), 3);
  assert.equal(nextReviewInterval('good', 3), 6);
  assert.equal(nextReviewInterval('good', 45), 60);
  assert.equal(nextReviewInterval('again', 12), 1);
});
