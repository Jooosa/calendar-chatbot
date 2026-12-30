# Calendar Chatbot

A small web app where you ask your calendar questions in plain English: "What do I have today?", "What tasks are due soon?".

![The chat answering "What do I have today?"](docs/screenshot.png)

## What it does

- Create an account and log in. Each user sees only their own events.
- Import a calendar from an `.ics` link or file (Google, Outlook, Apple and others), or add events by hand. See the [import guide](CALENDAR_IMPORT_GUIDE.md).
- Ask about today, tomorrow, this week, your next event, your tasks and your projects.
- Works on a computer and on a phone.
- Works without an AI. With a Hugging Face key, a language model answers free questions about the calendar. If the model is not available, the app answers from the calendar itself.

## Try it

You need [Node.js](https://nodejs.org) 20 or newer.

```bash
npm install
```

Copy `.env.example` to `.env` and write a long random text after `JWT_SECRET=`. Then start the app:

```bash
npm run dev
```

Open http://localhost:3000 and create an account.

For something to ask about, make an example calendar and import the file `examples/example-calendar.ics` on the page. The events are made up and start from today.

```bash
npm run example
```

## Tests

```bash
npm test
```

12 tests start the real app and use it over HTTP: accounts, expired and forged logins, one user's events hidden from another, where a day and a week end, importing twice, broken files, and the chat with and without the AI.

## How it is built

| Part | Made with |
| --- | --- |
| Server | Node.js, Express, TypeScript |
| Page | HTML, CSS and JavaScript, no framework |
| Login | JSON Web Tokens, passwords hashed with bcrypt |
| Data | JSON files in `data/` (not in Git) |
| AI (optional) | Hugging Face, `openai/gpt-oss-20b` by default |

```
src/client/              the page
src/server/routes/       the addresses of the API
src/server/controllers/  check each request and answer it
src/server/services/     the calendar, the import and the chat
test/                    the tests
```

## Known limits

- A repeating event shows only its first date.
- JSON files are fine for one person or a demo. More users need a database.
- Before putting this online for others: limit login attempts, and stop the link import from reaching private network addresses.
- The AI part is tested with a stand-in for the model, not yet with the real service.

## Background

The first commit is my original project without its keys and calendar data. The fixes, the tests and this page after it were made with the help of Claude Code.
