import { AI_CONFIG } from "../config/aiConfig";
import { supabase } from "../lib/supabaseClient";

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