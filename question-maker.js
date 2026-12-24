const makerForm = document.querySelector('#question-maker-form');
const makerMessage = document.querySelector('#question-maker-message');
const previewList = document.querySelector('#question-previews');
const addGeneratedButton = document.querySelector('#add-generated-cards');
let generatedCards = [];
const { splitNotesIntoStatements, makeRecallCard } = StudyspaceCore;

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
  document.querySelector('#review-question').focus();
});
