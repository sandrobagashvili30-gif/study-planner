const STORAGE_KEY = 'studyspace.sessions.v1';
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

function loadSessions() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    if (!Array.isArray(stored)) throw new Error('Saved study plan is not a list.');
    return stored;
  } catch (error) {
    console.error('Could not load your saved study plan.', error);
    window.alert('Your saved plan could not be read. You can still add sessions, but older saved data may be unavailable.');
    return [];
  }
}

let sessions = loadSessions();
dateInput.value = localDateString(new Date());

function saveSessions() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions));
    return true;
  } catch (error) {
    console.error('Could not save your study plan.', error);
    window.alert('Could not save your plan in this browser. Check your browser storage settings and try again.');
    return false;
  }
}

function formatDate(value) {
  const date = new Date(`${value}T00:00:00`);
  return new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' }).format(date);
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

function render() {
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
    check.setAttribute('aria-label', `${session.done ? 'Mark incomplete' : 'Mark complete'}: ${session.topic}`);
    check.textContent = session.done ? '✓' : '';
    check.addEventListener('click', () => {
      session.done = !session.done;
      saveSessions();
      render();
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

    const remove = document.createElement('button');
    remove.className = 'delete-button';
    remove.type = 'button';
    remove.setAttribute('aria-label', `Delete: ${session.topic}`);
    remove.textContent = '×';
    remove.addEventListener('click', () => {
      sessions = sessions.filter((item) => item.id !== session.id);
      saveSessions();
      render();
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
  saveSessions();
  form.reset();
  dateInput.value = localDateString(new Date());
  document.querySelector('#duration').value = '30';
  filter.value = 'all';
  render();
  document.querySelector('#topic').focus();
});

filter.addEventListener('change', render);
render();
