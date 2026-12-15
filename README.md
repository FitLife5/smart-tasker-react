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

### Налаштування AI-2 (RAG та векторний пошук)

1. **Завантаження моделі embeddings в Ollama:**
   ```bash
   ollama pull embeddinggemma

### Налаштування таблиці record_embeddings та функції пошуку у Supabase (SQL Editor):
   CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE IF NOT EXISTS record_embeddings (
  record_id bigint PRIMARY KEY REFERENCES tasks(id) ON DELETE CASCADE,
  content text NOT NULL,
  embedding vector(768) NOT NULL
);

ALTER TABLE record_embeddings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow all access to record_embeddings"
ON record_embeddings FOR ALL
TO anon, authenticated
USING (true)
WITH CHECK (true);

CREATE OR REPLACE FUNCTION public.match_records (
  query_embedding float8[],
  match_count int DEFAULT 3
)
RETURNS TABLE (
  record_id bigint,
  content text,
  similarity float
)
LANGUAGE sql STABLE
SECURITY DEFINER
SET search_path = public, extensions
AS $$ SELECT re.record_id, re.content, 1 - (re.embedding <=> query_embedding::vector(768)) AS similarity FROM public.record_embeddings re ORDER BY re.embedding <=> query_embedding::vector(768) LIMIT match_count; $$;

sі