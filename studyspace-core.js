(function exposeStudyspaceCore(root) {
  const stopWords = new Set([
    'about', 'after', 'again', 'also', 'although', 'among', 'because', 'before', 'being', 'between',
    'could', 'does', 'during', 'each', 'from', 'have', 'into', 'more', 'most', 'other', 'over',
    'same', 'should', 'some', 'such', 'than', 'that', 'their', 'there', 'these', 'they', 'this',
    'those', 'through', 'under', 'until', 'very', 'were', 'what', 'when', 'where', 'which', 'while',
    'with', 'would', 'your', 'the', 'and', 'for', 'but', 'not', 'are', 'was', 'were', 'will', 'can',
    'has', 'had', 'its', 'our', 'you', 'them', 'then', 'because', 'therefore', 'cause', 'causes',
    'leads', 'lead', 'result', 'results', 'produces', 'make', 'makes', 'made', 'used', 'use', 'uses',
  ]);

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

  function buildExamTasks(subject, examDate, today) {
    const todayDate = parseLocalDate(today);
    const daysUntil = Math.round((parseLocalDate(examDate) - todayDate) / 86_400_000);
    if (!subject || daysUntil < 0) return null;

    const offsets = [...new Set(daysUntil === 0 ? [0] : [0, Math.round(daysUntil / 2), daysUntil - 1])];
    const tasks = offsets.map((offset, index) => {
      let topic;
      if (daysUntil === 0) topic = `Quick recall and calm review for ${subject}`;
      else if (index === 0) topic = `Map the topics and spot weak areas in ${subject}`;
      else if (offset === daysUntil - 1) topic = `Do timed practice and review mistakes for ${subject}`;
      else topic = `Recall the toughest ${subject} topic from memory`;
      const dueDateDate = new Date(todayDate);
      dueDateDate.setDate(dueDateDate.getDate() + offset);
      const dueDate = localDateString(dueDateDate);
      return { topic, dueDate, duration: 25, subject };
    });
    return { daysUntil, tasks };
  }

  function nextReviewInterval(rating, intervalDays) {
    return rating === 'again' ? 1 : (intervalDays ? Math.min(60, Math.round(intervalDays * 2)) : 3);
  }

  const core = {
    buildExamTasks,
    localDateString,
    makeRecallCard,
    nextReviewInterval,
    parseLocalDate,
    splitNotesIntoStatements,
  };

  if (typeof module === 'object' && module.exports) module.exports = core;
  root.StudyspaceCore = core;
}(globalThis));
