

# SmartTasker

A task planner web app with AI features that helps users turn free text into tasks, search notes with RAG, and plan their week using an AI agent.

![Main screen](docs/screenshots/main.png)

## Features
- Full CRUD for tasks (create, read, update status/fields, delete) sorted by deadline using Supabase
- AI: Create tasks automatically from free-form text (title and deadline extraction)
- AI: Search and answer questions over task notes with sources using RAG (PostgreSQL pgvector)
- AI: Weekly planning agent with tool calling (`get_today`, `list_tasks`, `create_task`)
- AI Hardening: 90s timeouts, retries, rate limiting (10 req/min), input/output limits, logging, and prompt injection protection

## Tech stack
React, Vite, JavaScript, Supabase (PostgreSQL + pgvector), Ollama (`llama3.2`), Vitest

## How to run
1. Clone the repository and install dependencies:
   ```bash
   npm install

2. Create a .env file with your Supabase credentials (VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY).

3. Make sure Ollama is running locally on 127.0.0.1:11434 with the llama3.2 model.

4. Start the development server:

      ```npm run dev
5. Test

      ```npm test

### What I learned
Building full-stack CRUD apps with React and Supabase

Integrating local LLMs (RAG with pgvector and tool-calling agents)

Hardening AI features against timeouts, high costs, and prompt injection attacks

### Author
Ruslan - LinkedIn - Portfolio












Оскільки React працює у браузері, а API-ключ до AI категорично заборонено зберігати на клієнті, використовуємо клієнт-серверну архітектуру на базі JavaScript:

Клієнтська частина: React (Vite), HTML5, CSS3 (інтерфейс користувача, робота зі станом, HTTP-запити через fetch / axios).

Серверна частина: Node.js + Express (REST API, бізнес-логіка, безпечне зберігання ключа та звернення до LLM).

База даних: Supabase (платформа «бекенд як послуга» (BaaS) з відкритим кодом (open-source), побудована на базі реляційної бази даних PostgreSQL ).

AI-сервіс: Зовнішня мовна модель (LLM API — Gemini API або OpenAI API; конкретний провайдер підключається на дні 4).
## AI-помічник (AI-1): швидке створення завдань

У застосунку реалізовано функцію **«Швидке заповнення через AI»**, яка автоматично виділяє назву завдання та дату дедлайну з довільного тексту українською мовою за принципом *«AI пропонує — людина виправляє або підтверджує»*.

### Налаштування та запуск локальної LLM (Ollama)

1. Встановіть [Ollama](https://ollama.com/download) для вашої операційної системи.
2. Завантажте мовну модель `llama3.2`:
   ```bash
   ollama pull llama3.2
   ## AI-3: AI-агент планувальника завдань

Агент реалізований у `src/services/agentService.js` та `src/components/TaskAgent.jsx` (цикл обмежено 5 кроками).
Доступні інструменти:
- `get_today()` — отримання поточної дати у форматі `yyyy-MM-dd`;
- `list_tasks(status)` — читання завдань із Supabase з фільтром за статусом;
- `create_task(title, deadline)` — створення нового завдання з валідацією назви (мін. 3 символи) та дати, без права видалення записів.



# SmartTasker

A task planner web app with AI features that helps users turn free text into tasks, search notes with RAG, and plan their week using an AI agent.

![Main screen](docs/screenshots/main.png)

## Features
- Full CRUD for tasks (create, read, update status/fields, delete) sorted by deadline using Supabase
- AI: Create tasks automatically from free-form text (title and deadline extraction)
- AI: Search and answer questions over task notes with sources using RAG (PostgreSQL pgvector)
- AI: Weekly planning agent with tool calling (`get_today`, `list_tasks`, `create_task`)
- AI Hardening: 90s timeouts, retries, rate limiting (10 req/min), input/output limits, logging, and prompt injection protection

## Tech stack
React, Vite, JavaScript, Supabase (PostgreSQL + pgvector), Ollama (`llama3.2`), Vitest

## How to run
1. Clone the repository and install dependencies:
   ```bash
   npm install