# Calendar Chatbot

An AI-powered calendar assistant that helps you manage your schedule, tasks, and projects using natural language.

## Features

- 💬 Natural language chat interface powered by Claude Sonnet 4.5
- 📅 View today's schedule and weekly overview
- ✅ Track tasks and due dates
- 📊 Manage projects
- 🎯 Quick action buttons for common queries
- ➕ Add events, tasks, and projects through the UI

## Setup

1. Install dependencies:
```bash
npm install
```

2. Create a `.env` file and add your Anthropic API key:
```
ANTHROPIC_API_KEY=your_api_key_here
PORT=3000
```

3. Start the development server:
```bash
npm run dev
```

4. Open your browser to `http://localhost:3000`

## Local helper scripts

This repository includes convenience scripts to bootstrap and run the project on your machine:

- POSIX (macOS / Linux / WSL):
  - `bash scripts/install-and-run.sh`

- Windows (PowerShell):
  - `powershell -ExecutionPolicy Bypass -File .\scripts\install-and-run.ps1`

What the scripts do:
- Optionally use `nvm` / `nvm-windows` to ensure Node 20
- Install dependencies (`npm ci` or `npm install`)
- Copy `.env.example` to `.env` if it does not exist
- Start the dev server with `npm run dev`

## Usage

Ask questions like:
- "What do I have today?"
- "What's coming up this week?"
- "What tasks are due soon?"
- "Tell me about my projects"

## Tech Stack

- **Backend**: Node.js, Express, TypeScript
- **Frontend**: HTML, CSS, TypeScript
- **AI**: Anthropic Claude Sonnet 4.5
- **Data**: JSON file storage
