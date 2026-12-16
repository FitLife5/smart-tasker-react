import { AI_CONFIG } from "../config/aiConfig";
import { supabase } from "../lib/supabaseClient";
import { indexTask } from "./ragService";
import agentSystemPrompt from "../../Prompts/ai3-system.txt?raw";

const MAX_STEPS = 5;

// JSON-схеми інструментів для Ollama 
export const AGENT_TOOLS_SCHEMA = [
  {
    type: "function",
    function: {
      name: "get_today",
      description: "Returns today's date in the format yyyy-MM-dd.",
      parameters: {
        type: "object",
        properties: {},
        required: [],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "list_tasks",
      description:
        "Lists user tasks from the database. Pass empty string '' to get all tasks, or filter by status ('planned', 'in_progress', 'done').",
      parameters: {
        type: "object",
        properties: {
          status: {
            type: "string",
            description:
              "Task status filter ('planned', 'in_progress', 'done') or empty string '' for all tasks.",
          },
        },
        required: ["status"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "create_task",
      description:
        "Creates a new task with status 'planned'. Title must be at least 3 characters long, deadline must be in yyyy-MM-dd format.",
      parameters: {
        type: "object",
        properties: {
          title: {
            type: "string",
            description: "Title of the task (required, at least 3 characters).",
          },
          deadline: {
            type: "string",
            description: "Deadline date in yyyy-MM-dd format (e.g. 2026-12-20).",
          },
        },
        required: ["title", "deadline"],
      },
    },
  },
];

// Виконання конкретного інструмента + запис у журнал actions
async function executeTool(name, args, actionsLog) {
  // 1. Інструмент get_today
  if (name === "get_today") {
    const today = new Date().toISOString().slice(0, 10);
    actionsLog.push(`get_today() -> ${today}`);
    return today;
  }

  // 2. Інструмент читання list_tasks
  if (name === "list_tasks") {
    const status = typeof args?.status === "string" ? args.status.trim() : "";
    actionsLog.push(`list_tasks("${status}")`);

    let query = supabase
      .from("tasks")
      .select("id, title, deadline, status")
      .order("deadline", { ascending: true });

    if (status && ["planned", "in_progress", "done"].includes(status)) {
      query = query.eq("status", status);
    }

    const { data, error } = await query;
    if (error) {
      return `Error: failed to read tasks (${error.message})`;
    }

    return data && data.length > 0
      ? JSON.stringify(data)
      : "No tasks found.";
  }

  // 3. Інструмент дії create_task із перевіркою аргументів
  if (name === "create_task") {
    const title = typeof args?.title === "string" ? args.title.trim() : "";
    const deadline = typeof args?.deadline === "string" ? args.deadline.trim() : "";
    actionsLog.push(`create_task("${title}", "${deadline}")`);

    // Перевірка аргументів тими самими правилами, що й у формі застосунку
    if (!title || title.length < 3) {
      return "Error: title is required and must be at least 3 characters long.";
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(deadline)) {
      return "Error: deadline is required in format yyyy-MM-dd.";
    }

    const { data, error } = await supabase
      .from("tasks")
      .insert({
        title,
        deadline,
        status: "planned",
      })
      .select("id, title, deadline, status, notes")
      .single();

    if (error) {
      return `Error: database insert failed (${error.message})`;
    }

    // Оновлюємо векторний індекс , щоб нове завдання шукалося через RAG
    try {
      await indexTask(data);
    } catch (e) {
      console.warn("Не вдалося проіндексувати створене агентом завдання:", e);
    }

    return `Created task id=${data.id}: "${data.title}" (deadline: ${data.deadline}, status: ${data.status}).`;
  }

  return `Error: unknown tool "${name}". Deletion or unsupported operations are forbidden.`;
}

// Головний цикл агента 
export async function runTaskAgent(userText) {
  const actions = [];
  const messages = [
    { role: "system", content: agentSystemPrompt },
    { role: "user", content: userText },
  ];

  for (let step = 0; step < MAX_STEPS; step++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 60000);

    let response;
    try {
      response = await fetch(`${AI_CONFIG.endpoint}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: AI_CONFIG.model,
          messages,
          tools: AGENT_TOOLS_SCHEMA,
          stream: false,
          options: {
            temperature: 0.1,
            repeat_penalty: 1.2,
          },
        }),
        signal: controller.signal,
      });
    } catch (err) {
      if (err.name === "AbortError") {
        throw new Error("Перевищено час очікування локальної моделі Ollama");
      }
      throw new Error("AI-сервіс (Ollama) недоступний");
    } finally {
      clearTimeout(timer);
    }

    if (!response.ok) {
      throw new Error(`Помилка Ollama: ${response.status}`);
    }

    const data = await response.json();
    const assistantMessage = data.message;
    messages.push(assistantMessage);

    const toolCalls = assistantMessage?.tool_calls;

    // Якщо модель не просить викликати інструменти — цикл завершено, повертаємо відповідь
    if (!toolCalls || toolCalls.length === 0) {
      return {
        answer: assistantMessage?.content?.trim() || "Готово.",
        actions,
      };
    }

    // Виконуємо кожен запитаний інструмент і додаємо результат у повідомлення з роллю "tool"
    for (const call of toolCalls) {
      const fnName = call.function?.name;
      const fnArgs = call.function?.arguments || {};
      const toolOutput = await executeTool(fnName, fnArgs, actions);

      messages.push({
        role: "tool",
        content: String(toolOutput),
      });
    }
  }

  return {
    answer: "Агент досяг ліміту в 5 кроків і зупинив виконання.",
    actions,
  };
}

