# SmartTasker

A task planner web app with AI features that helps users turn free text into tasks, search notes with RAG, and plan their week using an AI agent.

![Main screen](docs/screenshots/main.png)

## Features
- Full CRUD for tasks (create, read, update status/fields, delete) sorted by deadline using Supabase
- AI-1: Create tasks automatically from free-form text (title and deadline extraction in strict JSON following a "human-in-the-loop" approach)
- AI-2: Search and answer questions over task notes with cited sources using RAG (PostgreSQL `pgvector`)
- AI-3: Weekly planning agent with tool calling (`get_today`, `list_tasks`, `create_task`), limited to 5 steps per run
- AI Hardening: 90s timeouts, retries, rate limiting (10 req/min), input/output limits, logging, and prompt injection protection

## Tech stack
React, Vite, JavaScript, Supabase (PostgreSQL + pgvector), Ollama (`llama3.2`), Vitest

## Architecture
```mermaid
flowchart LR
    User[User / Browser] --> App[React + Vite app]
    App --> Agent[AI Services & Agent: AI-1, AI-2, AI-3]
    Agent --> Chat[Ollama llama3.2]
    App --> Embed[Ollama embeddings]
    App --> Db[(Supabase PostgreSQL + pgvector)]
```

## AI features
| Feature | What it does | Model | Data sent to the model |
|---------|--------------|-------|------------------------|
| AI-1 | Extracts task title and deadline from free-form text in strict JSON | `llama3.2` | User free-text input |
| AI-2 | Answers questions over task notes using RAG with cited sources | embeddings + `llama3.2` | User question and relevant note chunks |
| AI-3 | Plans the week via tool calling (`get_today`, `list_tasks`, `create_task`) | `llama3.2` | User prompt, current date, existing tasks list |

**AI-3 Implementation Details:**
The agent is implemented in `src/services/agentService.js` and `src/components/TaskAgent.jsx` (the execution loop is capped at 5 steps). Available tools:
- `get_today()` — returns the current date in `yyyy-MM-dd` format;
- `list_tasks(status)` — reads tasks from Supabase filtered by status;
- `create_task(title, deadline)` — creates a new task with title (min. 3 chars) and deadline validation, with no permission to delete records.

Models run locally in Ollama (`127.0.0.1:11434`): data does not leave the computer.
Limitations: local LLM may occasionally misinterpret ambiguous relative dates or complex multi-step instructions; automated validation, rate limiting (10 req/min), and XML-tag prompt injection protection mitigate these risks.

## Installation and run
1. Install Node.js (v18+), Git, and [Ollama](https://ollama.com/download).
2. Download the local model:
   ```bash
   ollama pull llama3.2
   ```
3. Clone the repository and install dependencies:
   ```bash
   git clone https://github.com/FitLife5/smart-tasker-react.git
   cd smart-tasker-react
   npm install
   ```
4. Create a `.env` file in the project root with your Supabase credentials (never commit real values):
   ```env
   VITE_SUPABASE_URL=<your-supabase-project-url>
   VITE_SUPABASE_ANON_KEY=<your-supabase-anon-key>
   ```
5. Make sure Ollama is running locally on `[http://127.0.0.1:11434](http://127.0.0.1:11434)` with the `llama3.2` model.
6. Start the development server:
   ```bash
   npm run dev
   ```
7. Run the unit tests:
   ```bash
   npm test
   ```

## What I learned
- Building full-stack CRUD apps with React and Supabase
- Integrating local LLMs (RAG with `pgvector` and tool-calling agents)
- Hardening AI features against timeouts, high costs, and prompt injection attacks

## Author
Ruslan Vovchko - [LinkedIn](https://www.linkedin.com/in/ruslan-vovchko-0a338b457) - [Portfolio](https://fitlife5.github.io)