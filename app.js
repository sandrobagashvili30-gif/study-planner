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

const tutorEndpoint = String(window.STUDYSPACE_TUTOR_API || '').trim();
const tutorForm = document.querySelector('#tutor-form');
const tutorQuestion = document.querySelector('#tutor-question');
const tutorSubject = document.querySelector('#tutor-subject');
const tutorMode = document.querySelector('#tutor-mode');
const tutorMessages = document.querySelector('#tutor-messages');
const tutorStatus = document.querySelector('#tutor-status');
const tutorSend = document.querySelector('#tutor-send');
const chatHistory = [];

function appendTutorMessage(role, text, isTyping = false) {
  const message = document.createElement('article');
  message.className = `chat-message ${role === 'assistant' ? 'assistant-message' : 'user-message'}${isTyping ? ' typing-message' : ''}`;
  if (role === 'assistant') {
    const avatar = document.createElement('span');
    avatar.className = 'message-avatar';
    avatar.setAttribute('aria-hidden', 'true');
    avatar.textContent = '✦';
    message.append(avatar);
  }
  const bubble = document.createElement('div');
  bubble.className = 'message-bubble';
  if (isTyping) {
    bubble.innerHTML = '<span class="typing-dots" aria-label="Tutor is thinking"><i></i><i></i><i></i></span>';
  } else {
    const content = document.createElement('p');
    content.textContent = text;
    bubble.append(content);
  }
  message.append(bubble);
  tutorMessages.append(message);
  tutorMessages.scrollTop = tutorMessages.scrollHeight;
  return message;
}

function setTutorStatus(text, ready = false) {
  tutorStatus.textContent = text;
  tutorStatus.classList.toggle('is-ready', ready);
}

if (tutorEndpoint) {
  setTutorStatus('Ready when you are', true);
} else {
  setTutorStatus('Setup needed');
}

tutorForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!tutorForm.reportValidity()) return;
  if (!tutorEndpoint) {
    appendTutorMessage('assistant', 'The tutor needs a secure Claude API connection first. Follow the “Connect the tutor” steps in the project README; your API key belongs in the Worker secret settings, never in this page.');
    return;
  }

  let endpoint;
  try {
    endpoint = new URL(tutorEndpoint);
  } catch {
    appendTutorMessage('assistant', 'The tutor endpoint in config.js is not a valid URL. Check the Worker URL and try again.');
    return;
  }
  if (endpoint.protocol !== 'https:') {
    appendTutorMessage('assistant', 'The tutor endpoint must use HTTPS. Check the Worker URL in config.js.');
    return;
  }

  const content = tutorQuestion.value.trim();
  const subject = tutorSubject.value.trim();
  if (!content || !subject) return;
  const userMessage = { role: 'user', content };
  chatHistory.push(userMessage);
  appendTutorMessage('user', content);
  tutorQuestion.value = '';
  tutorSend.disabled = true;
  setTutorStatus('Thinking…');
  const typingMessage = appendTutorMessage('assistant', '', true);

  try {
    const response = await fetch(endpoint.href, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ subject, mode: tutorMode.value, messages: chatHistory.slice(-12) }),
      signal: AbortSignal.timeout(60000),
    });
    const result = await response.json();
    typingMessage.remove();
    if (!response.ok) throw new Error(result.error || `Tutor request failed (${response.status}).`);
    if (typeof result.reply !== 'string' || !result.reply.trim()) throw new Error('The tutor returned an empty reply. Try asking again.');
    chatHistory.push({ role: 'assistant', content: result.reply });
    appendTutorMessage('assistant', result.reply);
    setTutorStatus('Ready when you are', true);
  } catch (error) {
    typingMessage.remove();
    console.error('Tutor request failed.', error);
    const message = error.name === 'TimeoutError'
      ? 'The tutor took too long to reply. Please try again.'
      : error.message || 'Could not reach the tutor. Check your connection and Worker setup, then try again.';
    appendTutorMessage('assistant', message);
    setTutorStatus('Connection issue');
  } finally {
    tutorSend.disabled = false;
    tutorQuestion.focus();
  }
});

document.querySelectorAll('.quick-prompts button').forEach((button) => {
  button.addEventListener('click', () => {
    tutorMode.value = button.dataset.mode;
    tutorQuestion.value = button.dataset.prompt;
    tutorQuestion.focus();
    tutorForm.requestSubmit();
  });
});

document.querySelector('#clear-chat').addEventListener('click', () => {
  chatHistory.length = 0;
  tutorMessages.replaceChildren();
  appendTutorMessage('assistant', 'Fresh start! What subject are you working on? I can explain a tough idea, walk through a problem with you, or quiz you to see what you’ve learned.');
  setTutorStatus(tutorEndpoint ? 'Ready when you are' : 'Setup needed', Boolean(tutorEndpoint));
});
