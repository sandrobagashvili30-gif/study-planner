const STORAGE_KEY = 'studyspace.sessions.v1';
const FLASHCARD_KEY = 'studyspace.flashcards.v1';
const JOURNAL_KEY = 'studyspace.journal.v1';
const FOCUS_ROUNDS_KEY = 'studyspace.focusRounds.v1';
const form = document.querySelector('#session-form');
const list = document.querySelector('#session-list');
const emptyState = document.querySelector('#empty-state');
const filter = document.querySelector('#filter');
const dateInput = document.querySelector('#due-date');
const progressBar = document.querySelector('#progress-bar');

function localDateString(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function parseLocalDate(value) {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day);
}

function loadList(key, label) {
  try {
    const stored = JSON.parse(localStorage.getItem(key) || '[]');
    if (!Array.isArray(stored)) throw new Error(`${label} is not a list.`);
    return stored;
  } catch (error) {
    console.error(`Could not load ${label}.`, error);
    window.alert(`Your saved ${label} could not be read. You can continue, but older saved data may be unavailable.`);
    return [];
  }
}

let sessions = loadList(STORAGE_KEY, 'study plan');
dateInput.value = localDateString(new Date());

function saveList(key, value, label) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    console.error(`Could not save ${label}.`, error);
    window.alert(`Could not save your ${label} in this browser. Check your browser storage settings and try again.`);
    return false;
  }
}

function formatDate(value) {
  return new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' }).format(parseLocalDate(value));
}

function updateSummary() {
  const done = sessions.filter((session) => session.done).length;
  const total = sessions.length;
  document.querySelector('#progress-count').textContent = String(done);
  document.querySelector('#total-count').textContent = String(total);
  const percent = total ? Math.round((done / total) * 100) : 0;
  document.querySelector('#progress-fill').style.width = `${percent}%`;
  progressBar.setAttribute('aria-valuenow', String(percent));
  const next = sessions.filter((session) => !session.done).sort((a, b) => a.dueDate.localeCompare(b.dueDate))[0];
  document.querySelector('#next-due').textContent = next ? formatDate(next.dueDate) : 'No sessions yet';
}

let flashcards = loadList(FLASHCARD_KEY, 'recall cards');

function renderSessions() {
  list.replaceChildren();
  const visible = sessions
    .filter((session) => filter.value === 'all' || (filter.value === 'done' ? session.done : !session.done))
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));

  visible.forEach((session) => {
    const card = document.createElement('article');
    card.className = `session${session.done ? ' is-done' : ''}`;
    const check = document.createElement('button');
    check.className = 'check-button';
    check.type = 'button';
    check.setAttribute('aria-label', `${session.done ? 'Reopen' : 'Prove learning and complete'}: ${session.topic}`);
    check.textContent = session.done ? '✓' : '';
    check.addEventListener('click', () => {
      if (!session.done) {
        openProofDialog(session.id);
        return;
      }
      const previousProof = session.proof;
      session.done = false;
      delete session.proof;
      if (!saveList(STORAGE_KEY, sessions, 'study plan')) {
        session.done = true;
        if (previousProof) session.proof = previousProof;
        return;
      }
      renderSessions();
    });

    const content = document.createElement('div');
    content.className = 'session-content';
    const title = document.createElement('p');
    title.className = 'session-title';
    title.textContent = session.topic;
    const meta = document.createElement('div');
    meta.className = 'session-meta';
    if (session.subject) {
      const subject = document.createElement('span');
      subject.className = 'subject-tag';
      subject.textContent = session.subject;
      meta.append(subject);
    }
    const duration = document.createElement('span');
    duration.textContent = `${session.duration} min`;
    const due = document.createElement('span');
    due.className = 'session-date';
    due.textContent = formatDate(session.dueDate);
    meta.append(duration, due);
    content.append(title, meta);

    if (session.done && session.proof) {
      const proofRecord = document.createElement('details');
      proofRecord.className = 'proof-record';
      const proofSummary = document.createElement('summary');
      proofSummary.textContent = `Learning proof saved · ${session.proof.score}/3 flashcards`;
      const proofText = document.createElement('p');
      proofText.textContent = session.proof.explanation;
      proofRecord.append(proofSummary, proofText);
      content.append(proofRecord);
    }

    const remove = document.createElement('button');
    remove.className = 'delete-button';
    remove.type = 'button';
    remove.setAttribute('aria-label', `Delete: ${session.topic}`);
    remove.textContent = '×';
    remove.addEventListener('click', () => {
      sessions = sessions.filter((item) => item.id !== session.id);
      saveList(STORAGE_KEY, sessions, 'study plan');
      renderSessions();
    });
    card.append(check, content, remove);
    list.append(card);
  });

  emptyState.classList.toggle('visible', visible.length === 0);
  emptyState.innerHTML = sessions.length === 0
    ? 'Your plan starts with one small step.<br> Add a study session to get going.'
    : 'Nothing in this filter yet.';
  updateSummary();
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  if (!form.reportValidity()) return;
  const data = new FormData(form);
  const session = {
    id: crypto.randomUUID(),
    topic: String(data.get('topic')).trim(),
    subject: String(data.get('subject')).trim(),
    dueDate: String(data.get('dueDate')),
    duration: Number(data.get('duration')),
    done: false,
  };
  if (!session.topic || !session.dueDate || !Number.isInteger(session.duration) || session.duration < 5 || session.duration > 600) return;
  sessions.push(session);
  saveList(STORAGE_KEY, sessions, 'study plan');
  form.reset();
  dateInput.value = localDateString(new Date());
  document.querySelector('#duration').value = '30';
  filter.value = 'all';
  renderSessions();
  document.querySelector('#topic').focus();
});
filter.addEventListener('change', renderSessions);

const focusClock = document.querySelector('#focus-clock');
const focusStatus = document.querySelector('#focus-status');
const focusToggle = document.querySelector('#focus-toggle');
const focusProgress = document.querySelector('#focus-progress');
const focusProgressBar = document.querySelector('#focus-progress-bar');
let timerMinutes = 25;
let secondsRemaining = timerMinutes * 60;
let timerHandle = null;
let focusRounds = Number(localStorage.getItem(FOCUS_ROUNDS_KEY) || 0);
if (!Number.isFinite(focusRounds) || focusRounds < 0) focusRounds = 0;
document.querySelector('#focus-rounds').textContent = String(focusRounds);

function updateTimer() {
  const minutes = Math.floor(secondsRemaining / 60);
  const seconds = secondsRemaining % 60;
  const display = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  focusClock.textContent = display;
  focusClock.setAttribute('aria-label', `${minutes} minutes ${seconds} seconds remaining`);
  const elapsed = timerMinutes * 60 - secondsRemaining;
  focusProgress.style.width = `${Math.round((elapsed / (timerMinutes * 60)) * 100)}%`;
  focusProgressBar.setAttribute('aria-valuenow', String(elapsed));
  focusProgressBar.setAttribute('aria-valuemax', String(timerMinutes * 60));
}

function setTimerMode(minutes) {
  window.clearInterval(timerHandle);
  timerHandle = null;
  timerMinutes = minutes;
  secondsRemaining = minutes * 60;
  focusToggle.textContent = minutes === 25 ? 'Start focus' : 'Start break';
  focusStatus.textContent = minutes === 25 ? 'Ready for a focus sprint.' : 'Ready for a short reset.';
  document.querySelectorAll('.timer-mode').forEach((button) => {
    const selected = Number(button.dataset.minutes) === minutes;
    button.classList.toggle('is-selected', selected);
    button.setAttribute('aria-pressed', String(selected));
  });
  updateTimer();
}

document.querySelectorAll('.timer-mode').forEach((button) => {
  button.addEventListener('click', () => setTimerMode(Number(button.dataset.minutes)));
});
focusToggle.addEventListener('click', () => {
  if (timerHandle) {
    window.clearInterval(timerHandle);
    timerHandle = null;
    focusToggle.textContent = 'Resume';
    focusStatus.textContent = 'Paused. Take a breath, then continue.';
    return;
  }
  if (secondsRemaining === 0) setTimerMode(timerMinutes);
  focusToggle.textContent = 'Pause';
  focusStatus.textContent = timerMinutes === 25 ? 'One thing at a time. You’ve got this.' : 'Enjoy your break.';
  timerHandle = window.setInterval(() => {
    secondsRemaining = Math.max(0, secondsRemaining - 1);
    updateTimer();
    if (secondsRemaining === 0) {
      window.clearInterval(timerHandle);
      timerHandle = null;
      focusToggle.textContent = 'Start again';
      focusStatus.textContent = timerMinutes === 25 ? 'Sprint complete! Take a short break.' : 'Break over. Ready for another sprint?';
      if (timerMinutes === 25) {
        focusRounds += 1;
        localStorage.setItem(FOCUS_ROUNDS_KEY, String(focusRounds));
        document.querySelector('#focus-rounds').textContent = String(focusRounds);
      }
    }
  }, 1000);
});
document.querySelector('#focus-reset').addEventListener('click', () => setTimerMode(timerMinutes));
updateTimer();

let reviewQueue = [];
let activeCardId = null;
let answerRevealed = false;
let reviewedThisRound = 0;
const reviewProgress = document.querySelector('#review-progress');
const reviewQuestion = document.querySelector('#review-question');
const reviewAnswer = document.querySelector('#review-answer');
const revealAnswer = document.querySelector('#reveal-answer');
const rateAgain = document.querySelector('#rate-again');
const rateGood = document.querySelector('#rate-good');

function sortReviewQueue() {
  reviewQueue = [...flashcards].sort((a, b) => a.dueAt.localeCompare(b.dueAt)).map((card) => card.id);
}

function renderFlashcard() {
  document.querySelector('#card-count').textContent = `${flashcards.length} ${flashcards.length === 1 ? 'card' : 'cards'}`;
  document.querySelector('#review-all').hidden = flashcards.length === 0;
  const card = flashcards.find((item) => item.id === activeCardId);
  const canReview = Boolean(card);
  document.querySelector('#review-subject').hidden = !canReview;
  document.querySelector('#review-subject').textContent = canReview ? card.subject : '';
  reviewQuestion.textContent = canReview ? card.question : (flashcards.length ? 'You’ve reviewed every card in this round.' : 'Your question will appear here.');
  reviewAnswer.textContent = canReview && answerRevealed ? card.answer : '';
  reviewAnswer.hidden = !canReview || !answerRevealed;
  revealAnswer.disabled = !canReview || answerRevealed;
  rateAgain.disabled = !canReview || !answerRevealed;
  rateGood.disabled = !canReview || !answerRevealed;
  document.querySelector('#review-all').textContent = canReview ? 'Restart round' : 'Review all';
  reviewProgress.textContent = canReview
    ? `Card ${Math.min(reviewedThisRound + 1, flashcards.length)} of ${flashcards.length}`
    : (flashcards.length ? 'Round complete' : 'Add a card to start');
}

function startReview() {
  sortReviewQueue();
  reviewedThisRound = 0;
  activeCardId = reviewQueue.shift() || null;
  answerRevealed = false;
  renderFlashcard();
}

document.querySelector('#flashcard-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const cardForm = event.currentTarget;
  if (!cardForm.reportValidity()) return;
  const data = new FormData(cardForm);
  const card = {
    id: crypto.randomUUID(),
    subject: String(data.get('subject')).trim(),
    question: String(data.get('question')).trim(),
    answer: String(data.get('answer')).trim(),
    dueAt: new Date().toISOString(),
    intervalDays: 0,
  };
  if (!card.subject || !card.question || !card.answer) return;
  flashcards.push(card);
  saveList(FLASHCARD_KEY, flashcards, 'recall cards');
  cardForm.reset();
  if (!activeCardId) {
    startReview();
  } else {
    reviewQueue = flashcards
      .filter((item) => item.id !== activeCardId)
      .sort((a, b) => a.dueAt.localeCompare(b.dueAt))
      .map((item) => item.id);
    renderFlashcard();
  }
});

document.querySelector('#review-all').addEventListener('click', startReview);
revealAnswer.addEventListener('click', () => {
  answerRevealed = true;
  renderFlashcard();
});
document.querySelector('#rate-again').addEventListener('click', () => rateFlashcard('again'));
document.querySelector('#rate-good').addEventListener('click', () => rateFlashcard('good'));
function rateFlashcard(rating) {
  const card = flashcards.find((item) => item.id === activeCardId);
  if (!card) return;
  const days = rating === 'again' ? 1 : (card.intervalDays ? Math.min(60, Math.round(card.intervalDays * 2)) : 3);
  card.intervalDays = days;
  card.dueAt = new Date(Date.now() + days * 86_400_000).toISOString();
  saveList(FLASHCARD_KEY, flashcards, 'recall cards');
  reviewedThisRound += 1;
  if (rating === 'again') reviewQueue.push(card.id);
  activeCardId = reviewQueue.shift() || null;
  answerRevealed = false;
  renderFlashcard();
}
sortReviewQueue();
activeCardId = reviewQueue.shift() || null;
renderFlashcard();

let examDraft = [];
const examDateInput = document.querySelector('#exam-date');
examDateInput.min = localDateString(new Date());
document.querySelector('#exam-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const examForm = event.currentTarget;
  if (!examForm.reportValidity()) return;
  const data = new FormData(examForm);
  const subject = String(data.get('subject')).trim();
  const examDate = String(data.get('date'));
  const today = parseLocalDate(localDateString(new Date()));
  const target = parseLocalDate(examDate);
  const daysUntil = Math.round((target - today) / 86_400_000);
  if (!subject || daysUntil < 0) return;
  const offsets = [...new Set(daysUntil === 0 ? [0] : [0, Math.round(daysUntil / 2), daysUntil - 1])];
  const tasks = offsets.map((offset, index) => {
    let topic;
    if (daysUntil === 0) topic = `Quick recall and calm review for ${subject}`;
    else if (index === 0) topic = `Map the topics and spot weak areas in ${subject}`;
    else if (offset === daysUntil - 1) topic = `Do timed practice and review mistakes for ${subject}`;
    else topic = `Recall the toughest ${subject} topic from memory`;
    const dueDate = localDateString(new Date(today.getTime() + offset * 86_400_000));
    return { topic, dueDate, duration: 25, subject };
  });
  examDraft = tasks;
  document.querySelector('#exam-countdown').textContent = daysUntil === 0 ? 'Your exam is today. Keep review light and take a breath.' : `${daysUntil} ${daysUntil === 1 ? 'day' : 'days'} until your exam`;
  const steps = document.querySelector('#exam-steps');
  steps.replaceChildren();
  tasks.forEach((task) => {
    const item = document.createElement('li');
    const date = document.createElement('span');
    date.className = 'exam-step-date';
    date.textContent = formatDate(task.dueDate);
    const text = document.createElement('span');
    text.textContent = task.topic;
    item.append(date, text);
    steps.append(item);
  });
  document.querySelector('#exam-output').hidden = false;
});
document.querySelector('#add-exam-steps').addEventListener('click', () => {
  if (!examDraft.length) return;
  examDraft.forEach((task) => sessions.push({ ...task, id: crypto.randomUUID(), done: false }));
  saveList(STORAGE_KEY, sessions, 'study plan');
  renderSessions();
  document.querySelector('#exam-output').hidden = true;
  document.querySelector('#exam-form').reset();
});

const studyMethods = {
  recall: [
    'Close your notes and list everything you remember about the topic.',
    'Check your notes; mark only what you missed or got wrong.',
    'Test yourself again on those gaps, then schedule a quick revisit tomorrow.',
  ],
  reading: [
    'Preview headings and turn them into two questions you want answered.',
    'Read one small section, then look away and explain its main idea from memory.',
    'Write a three-line summary without copying; check it against the text.',
  ],
  problems: [
    'Try one problem without looking at an example; note where you get stuck.',
    'Study one worked example and explain why each step is allowed.',
    'Solve a similar problem from scratch, then check and correct your method.',
  ],
  writing: [
    'Write your main claim in one sentence and list the evidence you have.',
    'Make a rough outline: one point per paragraph, each linked to the claim.',
    'Draft one paragraph, then check whether its evidence supports your point.',
  ],
};
document.querySelector('#method-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const methodForm = event.currentTarget;
  if (!methodForm.reportValidity()) return;
  const data = new FormData(methodForm);
  const topic = String(data.get('topic')).trim();
  const steps = studyMethods[String(data.get('kind'))];
  if (!topic || !steps) return;
  document.querySelector('#method-result-title').textContent = `A 3-step routine for ${topic}`;
  const output = document.querySelector('#method-steps');
  output.replaceChildren();
  steps.forEach((step) => {
    const item = document.createElement('li');
    item.textContent = step;
    output.append(item);
  });
  document.querySelector('#method-output').hidden = false;
});

let journalEntries = loadList(JOURNAL_KEY, 'learning log');
function renderJournal() {
  const entries = document.querySelector('#journal-entries');
  entries.replaceChildren();
  document.querySelector('#journal-count').textContent = `${journalEntries.length} ${journalEntries.length === 1 ? 'note' : 'notes'}`;
  journalEntries.slice(0, 3).forEach((entry) => {
    const card = document.createElement('article');
    card.className = 'journal-entry';
    const heading = document.createElement('div');
    heading.className = 'journal-entry-heading';
    const subject = document.createElement('strong');
    subject.textContent = entry.subject;
    const date = document.createElement('time');
    date.dateTime = entry.date;
    date.textContent = formatDate(entry.date);
    heading.append(subject, date);
    const learned = document.createElement('p');
    learned.textContent = `Learned: ${entry.learned}`;
    const question = document.createElement('p');
    question.textContent = `Next question: ${entry.question}`;
    card.append(heading, learned, question);
    entries.append(card);
  });
}
document.querySelector('#journal-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const journalForm = event.currentTarget;
  if (!journalForm.reportValidity()) return;
  const data = new FormData(journalForm);
  const entry = {
    id: crypto.randomUUID(),
    subject: String(data.get('subject')).trim(),
    learned: String(data.get('learned')).trim(),
    question: String(data.get('question')).trim(),
    date: localDateString(new Date()),
  };
  if (!entry.subject || !entry.learned || !entry.question) return;
  journalEntries.unshift(entry);
  journalEntries = journalEntries.slice(0, 50);
  saveList(JOURNAL_KEY, journalEntries, 'learning log');
  journalForm.reset();
  renderJournal();
});
renderJournal();

const proofDialog = document.querySelector('#proof-dialog');
const proofSubject = document.querySelector('#proof-subject');
const proofExplanation = document.querySelector('#proof-explanation');
const proofIntro = document.querySelector('#proof-intro');
const proofQuizStage = document.querySelector('#proof-quiz');
const proofResult = document.querySelector('#proof-result');
const proofError = document.querySelector('#proof-error');
let proofSessionId = null;
let proofCards = [];
let proofCardIndex = 0;
let proofScore = 0;
let proofTeachback = '';

function openProofDialog(sessionId) {
  const session = sessions.find((item) => item.id === sessionId);
  if (!session) return;
  proofSessionId = sessionId;
  proofCards = [];
  proofCardIndex = 0;
  proofScore = 0;
  proofTeachback = '';
  proofExplanation.value = '';
  proofError.hidden = true;
  proofError.textContent = '';
  document.querySelector('#proof-session-label').textContent = `Session: ${session.topic}`;
  proofSubject.replaceChildren();
  const placeholder = document.createElement('option');
  placeholder.value = '';
  placeholder.textContent = 'Choose a subject';
  proofSubject.append(placeholder);
  const subjects = [...new Map(flashcards.map((card) => [card.subject.trim().toLocaleLowerCase(), card.subject.trim()])).values()]
    .filter((subject) => !session.subject || subject.toLocaleLowerCase() === session.subject.trim().toLocaleLowerCase())
    .sort((a, b) => a.localeCompare(b));
  subjects.forEach((subject) => {
    const option = document.createElement('option');
    option.value = subject;
    option.textContent = subject;
    proofSubject.append(option);
  });
  const matchingSubject = subjects.find((subject) => subject.toLocaleLowerCase() === (session.subject || '').trim().toLocaleLowerCase());
  if (matchingSubject) proofSubject.value = matchingSubject;
  else if (!session.subject && subjects.length === 1) proofSubject.value = subjects[0];
  proofIntro.hidden = false;
  proofQuizStage.hidden = true;
  proofResult.hidden = true;
  proofDialog.showModal();
}

function showProofError(message) {
  proofError.textContent = message;
  proofError.hidden = false;
}

document.querySelector('#proof-start').addEventListener('click', () => {
  proofError.hidden = true;
  const explanation = proofExplanation.value.trim();
  if (explanation.length < 40) {
    showProofError('Please write at least 40 characters explaining what you learned.');
    proofExplanation.focus();
    return;
  }
  const subject = proofSubject.value;
  if (!subject) {
    showProofError('Choose a flashcard subject first. If you have none, create at least three matching cards in Study Lab.');
    proofSubject.focus();
    return;
  }
  const matching = flashcards.filter((card) => card.subject.trim().toLocaleLowerCase() === subject.trim().toLocaleLowerCase());
  if (matching.length < 3) {
    showProofError(`You need three flashcards for ${subject}. Add ${3 - matching.length} more in Study Lab, then try again.`);
    return;
  }
  proofTeachback = explanation;
  proofCards = matching.sort((a, b) => a.dueAt.localeCompare(b.dueAt)).slice(0, 3);
  proofCardIndex = 0;
  proofScore = 0;
  proofIntro.hidden = true;
  proofQuizStage.hidden = false;
  proofResult.hidden = true;
  renderProofQuestion();
});

function renderProofQuestion() {
  const card = proofCards[proofCardIndex];
  document.querySelector('#proof-counter').textContent = `Question ${proofCardIndex + 1} of 3`;
  document.querySelector('#proof-score').textContent = `${proofScore} known`;
  document.querySelector('#proof-question').textContent = card.question;
  document.querySelector('#proof-answer').textContent = card.answer;
  document.querySelector('#proof-answer').hidden = true;
  document.querySelector('#proof-reveal').hidden = false;
  document.querySelector('#proof-grade').hidden = true;
}

document.querySelector('#proof-reveal').addEventListener('click', () => {
  document.querySelector('#proof-answer').hidden = false;
  document.querySelector('#proof-reveal').hidden = true;
  document.querySelector('#proof-grade').hidden = false;
});
document.querySelector('#proof-missed').addEventListener('click', () => gradeProofCard(false));
document.querySelector('#proof-knew').addEventListener('click', () => gradeProofCard(true));

function gradeProofCard(knewIt) {
  const card = proofCards[proofCardIndex];
  const days = knewIt ? (card.intervalDays ? Math.min(60, Math.round(card.intervalDays * 2)) : 3) : 1;
  card.intervalDays = days;
  card.dueAt = new Date(Date.now() + days * 86_400_000).toISOString();
  if (knewIt) proofScore += 1;
  saveList(FLASHCARD_KEY, flashcards, 'recall cards');
  proofCardIndex += 1;
  if (proofCardIndex < proofCards.length) {
    renderProofQuestion();
    return;
  }
  proofQuizStage.hidden = true;
  proofResult.hidden = false;
  document.querySelector('#proof-result-score').textContent = `${proofScore}/3`;
  const passed = proofScore === 3;
  document.querySelector('#proof-result-message').textContent = passed
    ? 'All three were marked correct. Save your teach-back with this completed session.'
    : 'A session needs 3/3 to pass. Review the cards, then try again.';
  document.querySelector('#proof-complete').hidden = !passed;
  document.querySelector('#proof-retry').hidden = passed;
  document.querySelector('#proof-review-link').hidden = passed;
}

document.querySelector('#proof-complete').addEventListener('click', () => {
  const session = sessions.find((item) => item.id === proofSessionId);
  if (!session || proofScore !== 3 || proofTeachback.length < 40) return;
  session.done = true;
  session.proof = {
    explanation: proofTeachback,
    subject: proofSubject.value,
    score: proofScore,
    cardIds: proofCards.map((card) => card.id),
    completedAt: new Date().toISOString(),
  };
  if (!saveList(STORAGE_KEY, sessions, 'study plan')) {
    session.done = false;
    delete session.proof;
    return;
  }
  proofDialog.close();
  renderSessions();
});
document.querySelector('#proof-retry').addEventListener('click', () => {
  proofIntro.hidden = false;
  proofQuizStage.hidden = true;
  proofResult.hidden = true;
});
document.querySelector('#proof-close').addEventListener('click', () => proofDialog.close());
document.querySelector('#proof-review-link').addEventListener('click', () => proofDialog.close());
renderSessions();
