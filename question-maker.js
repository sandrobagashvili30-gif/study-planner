const makerForm = document.querySelector('#question-maker-form');
const makerMessage = document.querySelector('#question-maker-message');
const previewList = document.querySelector('#question-previews');
const addGeneratedButton = document.querySelector('#add-generated-cards');
let generatedCards = [];

const stopWords = new Set([
  'about', 'after', 'again', 'also', 'although', 'among', 'because', 'before', 'being', 'between',
  'could', 'does', 'during', 'each', 'from', 'have', 'into', 'more', 'most', 'other', 'over',
  'same', 'should', 'some', 'such', 'than', 'that', 'their', 'there', 'these', 'they', 'this',
  'those', 'through', 'under', 'until', 'very', 'were', 'what', 'when', 'where', 'which', 'while',
  'with', 'would', 'your', 'the', 'and', 'for', 'but', 'not', 'are', 'was', 'were', 'will', 'can',
  'has', 'had', 'its', 'our', 'you', 'them', 'then', 'because', 'therefore', 'cause', 'causes',
  'leads', 'lead', 'result', 'results', 'produces', 'make', 'makes', 'made', 'used', 'use', 'uses',
]);

function splitNotesIntoStatements(notes) {
  return notes
    .split(/\n+/)
    .flatMap((line) => line.match(/[^.!?]+[.!?]?/g) || [])
    .map((statement) => statement.trim().replace(/^(?:[-*•]|\d+[.)])\s*/, ''))
    .filter((statement) => statement.length >= 18);
}

function makeRecallCard(statement, subject) {
  const definition = statement.match(/^(.{2,70}?)\s+(is|are|means|refers to|describes)\s+(.{8,})$/i);
  if (definition) {
    const term = definition[1].replace(/^(?:the|a|an)\s+/i, '').trim();
    const verb = definition[2].toLowerCase();
    const prompt = verb === 'are' ? `What are ${term}?`
      : verb === 'means' ? `What does ${term} mean?`
        : verb === 'refers to' ? `What does ${term} refer to?`
          : verb === 'describes' ? `What does ${term} describe?`
            : `What is ${term}?`;
    return { subject, question: prompt, answer: definition[3].trim() };
  }

  const words = statement.match(/[A-Za-z][A-Za-z'-]*/g) || [];
  const keyTerm = words.find((word) => word.length >= 4 && !stopWords.has(word.toLowerCase()));
  if (keyTerm) {
    const position = statement.toLowerCase().indexOf(keyTerm.toLowerCase());
    const question = `Fill in the missing key term: ${statement.slice(0, position)}_____ ${statement.slice(position + keyTerm.length)}`.replace(/\s+/g, ' ').trim();
    return { subject, question, answer: keyTerm };
  }
  return { subject, question: `What is one key idea about ${subject}?`, answer: statement };
}

function renderPreviews(cards) {
  previewList.replaceChildren();
  cards.forEach((card, index) => {
    const preview = document.createElement('article');
    preview.className = 'question-preview';
    const question = document.createElement('strong');
    question.textContent = `${index + 1}. ${card.question}`;
    const answer = document.createElement('p');
    answer.textContent = `Answer: ${card.answer}`;
    preview.append(question, answer);
    previewList.append(preview);
  });
  previewList.hidden = cards.length === 0;
  addGeneratedButton.hidden = cards.length === 0;
  addGeneratedButton.textContent = `Add ${cards.length} ${cards.length === 1 ? 'card' : 'cards'} to my deck`;
}

makerForm.addEventListener('submit', (event) => {
  event.preventDefault();
  if (!makerForm.reportValidity()) return;
  const data = new FormData(makerForm);
  const subject = String(data.get('subject')).trim();
  const notes = String(data.get('notes')).trim();
  if (!subject || notes.length < 40) {
    makerMessage.textContent = 'Add a subject and at least 40 characters of notes so there is enough material to make useful cards.';
    makerMessage.hidden = false;
    return;
  }
  const statements = splitNotesIntoStatements(notes);
  generatedCards = statements.slice(0, 10).map((statement) => ({
    id: crypto.randomUUID(),
    ...makeRecallCard(statement, subject),
    dueAt: new Date().toISOString(),
    intervalDays: 0,
  }));
  if (generatedCards.length < 3) {
    makerMessage.textContent = `Found ${generatedCards.length} usable note${generatedCards.length === 1 ? '' : 's'}. Add at least 3 complete statements (each at least 18 characters) so the cards can be used for a session check.`;
    makerMessage.hidden = false;
    renderPreviews([]);
    return;
  }
  makerMessage.textContent = `Made ${generatedCards.length} draft cards from your notes. Review the questions and answers before adding them.`;
  makerMessage.hidden = false;
  renderPreviews(generatedCards);
});

addGeneratedButton.addEventListener('click', () => {
  if (generatedCards.length < 3) return;
  const previousLength = flashcards.length;
  flashcards.push(...generatedCards);
  if (!saveList(FLASHCARD_KEY, flashcards, 'recall cards')) {
    flashcards.length = previousLength;
    return;
  }
  if (!activeCardId) {
    startReview();
  } else {
    reviewQueue.push(...generatedCards.map((card) => card.id));
    renderFlashcard();
  }
  makerMessage.textContent = `Added ${generatedCards.length} cards to ${generatedCards[0].subject}. They’re ready for review and session checks.`;
  makerMessage.hidden = false;
  generatedCards = [];
  renderPreviews([]);
});
