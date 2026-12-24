# Studyspace

Studyspace is a browser-based study planner and toolkit. It runs without an account, API key, paid service, or backend.

## Features

- **Study planner:** Add sessions, dates, and durations; track upcoming work.
- **Completion proof:** Write a teach-back of at least 40 characters and self-check three recall cards before completing a session. Proof is saved with the session and can be reopened later. The quiz is self-graded; the app cannot verify free-text answers.
- **Focus sprint:** Use a 25-minute focus timer or 5- and 15-minute breaks.
- **Recall cards:** Create cards and space reviews out. The notes question maker drafts definition and fill-in-the-blank cards; check previews before adding them.
- **Exam runway:** Turn an exam date into revision checkpoints.
- **Study method picker:** Get a routine for reading, memorizing, problem practice, or essay writing.
- **Learning log:** Record what you learned and what you still want to understand.

## Run locally

Use a current browser with JavaScript and browser storage enabled. From the project directory, serve the files locally:

```sh
python3 -m http.server 8000
```

Open <http://localhost:8000>. Serving over HTTP avoids browser differences in storage behavior for `file://` pages. No runtime packages need to be installed. The app and its styling load from this repository; its data remains in the browser.

## Tests

The core date, exam-planning, review-scheduling, and note-to-card logic has automated tests using Node's built-in test runner:

```sh
npm test
```

No test dependencies are required.

## Contributing

Small, focused contributions are welcome. Open an issue to describe a bug or proposed change, then submit a pull request with a clear summary and verification steps. Keep the app account-free and local-only: do not add telemetry, remote data storage, API keys, paid services, or external runtime dependencies. Add focused tests for changed core behavior and check keyboard access and responsive layout for interface changes. This repository does not currently define a license; please do not assume reuse or contribution terms beyond the repository's stated permissions.

## Privacy and limitations

Sessions, cards, focus counts, learning logs, and completion proofs are stored in browser storage on the current device. There is no synchronization or built-in backup; clearing browser storage can permanently remove this data. The note-to-card feature uses simple text heuristics, not AI, and its drafts can be incorrect or incomplete. Completion proofs are self-reported and the app cannot objectively assess understanding or free-text answers. Browser background throttling may affect timer precision.
