# Studyspace

A calm study planner with a Claude-powered tutor that can explain concepts, coach you through problems, quiz you, and help make a study plan. Your planner stays in browser storage; chat is sent to Anthropic through a small private-key-protecting Worker.

## Features

- Plan study sessions by subject, date, and duration; track completion and progress
- Chat with a subject-aware tutor in study coach, simple explanation, quiz, and planning modes
- Start quickly with built-in prompt buttons; clear the in-memory chat at any time
- Responsive layout for desktop and mobile

## Open the website

The planner works on its own. Open `index.html` in a browser or visit the GitHub Pages site. To enable the AI tutor, complete the setup below. The Claude API requires its own API key and billing; a Claude chat subscription or free-trial offer does not include API access.

## Connect the tutor

The API key must never be placed in this public repository or in `config.js`.

1. Create an API key in the Anthropic Console and set an API spend limit there. Keep the key private.
2. In Cloudflare, open **Workers & Pages → Create → Worker** and create a Worker named for your tutor. Paste the contents of `worker/index.js` into the Worker editor and deploy it.
3. In the Worker’s **Settings → Variables and Secrets**, add `ANTHROPIC_API_KEY` as a **Secret**. Optionally add `ANTHROPIC_MODEL` as a text variable if you want to use another model available to your API account. Deploy the Worker again after saving the secret.
4. Copy the Worker URL. In `config.js`, set `window.STUDYSPACE_TUTOR_API` to the URL ending in `/api/tutor` (for example, `https://your-worker.workers.dev/api/tutor`) and commit that change to `main`.
5. Wait for GitHub Pages to redeploy, then reload the site. Enter a subject and ask a question.

The Worker only accepts browser requests from this site’s GitHub Pages origin, caps request size and conversation length, and never returns the API key to the browser. Restricting browser origins is not a complete abuse or billing safeguard: keep an API spend limit enabled in the Anthropic Console and monitor usage.

## Data and privacy

Study sessions are stored in local browser storage and do not get sent to the tutor. The selected subject and conversation are sent to Anthropic for a reply. Chat is kept in memory only for the current page session and is not saved by this app. Don’t include personal or sensitive information in a chat. AI answers can be mistaken, so verify important information.
