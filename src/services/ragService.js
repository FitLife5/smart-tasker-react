import { AI_CONFIG } from "../config/aiConfig";
import { supabase } from "../lib/supabaseClient";
import systemPromptText from "../../Prompts/ai2-system.txt?raw";

// Формування тексту фрагмента (Назва + дедлайн + статус)
export function formatTaskFragment(task) {
  return `Title: ${task.title}. Deadline: ${task.deadline || "не вказано"}. Status: ${task.status || "Нове"}`;
}

// Отримання вектора (768 чисел) через Ollama embeddinggemma
export async function createEmbedding(text) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), AI_CONFIG.timeoutMs);

  try {
    const response = await fetch(`${AI_CONFIG.endpoint}/api/embed`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: AI_CONFIG.embeddingModel,
        input: text,
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`Помилка Ollama Embeddings: ${response.status}`);
    }

    const data = await response.json();
    const vector = data.embeddings?.[0];

    if (!Array.isArray(vector) || vector.length !== 768) {
      throw new Error("Некоректна розмірність вектора від моделі embeddings");
    }

    return vector;
  } catch (err) {
    if (err.name === "AbortError") {
      throw new Error("Перевищено час очікування від моделі embeddings (Ollama)");
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

// Збереження або оновлення вектора одного завдання
export async function indexTask(task) {
  if (!task?.id) return;
  const content = formatTaskFragment(task);
  const embedding = await createEmbedding(content);

  const { error } = await supabase
    .from("record_embeddings")
    .upsert(
      { record_id: task.id, content, embedding },
      { onConflict: "record_id" }
    );

  if (error) throw error;
}

// Видалення вектора при видаленні завдання
export async function deleteTaskIndex(recordId) {
  const { error } = await supabase
    .from("record_embeddings")
    .delete()
    .eq("record_id", recordId);

  if (error) throw error;
}

// Повна переіндексація всіх наявних завдань
export async function reindexAllTasks(tasks) {
  for (const task of tasks) {
    await indexTask(task);
  }
}

//  Векторний пошук top-k найближчих записів через pgvector у Supabase
export async function searchTasksByVector(question, k = 3) {
  const queryEmbedding = await createEmbedding(question);

  const { data, error } = await supabase.rpc("match_records", {
    query_embedding: queryEmbedding,
    match_count: k,
  });

  if (error) {
    throw new Error(`Помилка пошуку в базі даних: ${error.message}`);
  }

  return data || [];
}

// Крок 7: Генерація відповіді на основі знайденого контексту (RAG)
export async function askRagAssistant(question) {
  const found = await searchTasksByVector(question, 3);

  if (!found.length) {
    return {
      answer: "У ваших записах не знайдено інформації для відповіді на це запитання.",
      sources: [],
    };
  }

  const context = found
    .map((item, idx) => `[${idx + 1}] ${item.content}`)
    .join("\n");

  const userMessage = `CONTEXT:\n${context}\n\nQUESTION: ${question}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), AI_CONFIG.timeoutMs);

  try {
    const response = await fetch(`${AI_CONFIG.endpoint}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: AI_CONFIG.model,
        messages: [
          { role: "system", content: systemPromptText },
          { role: "user", content: userMessage },
        ],
        stream: false,
        options: {
          temperature: 0.1,
          repeat_penalty: 1.25,
          num_predict: 200,
        },
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`Помилка локальної моделі Ollama: ${response.status}`);
    }

    const data = await response.json();
    return {
      answer: data.message?.content?.trim() || "Порожня відповідь моделі.",
      sources: found,
    };
  } catch (err) {
    if (err.name === "AbortError") {
      throw new Error("Перевищено час очікування відповіді від Ollama");
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}