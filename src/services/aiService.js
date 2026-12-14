import { AI_CONFIG } from "../config/aiConfig.js";
import ai1PromptTemplate from "../../Prompts/ai1-system.txt?raw";

const TASK_SCHEMA = {
  type: "object",
  properties: {
    title: {
      type: "string",
      description: "Short clear task title in Ukrainian",
    },
    deadline: {
      type: "string",
      description:
        "Task deadline date in YYYY-MM-DD format, or empty string if not specified",
    },
  },
  required: ["title", "deadline"],
};

export async function askOllama(
  systemInstructions,
  userText,
  jsonSchema = null,
) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), AI_CONFIG.timeoutMs);

  try {
    const body = {
      model: AI_CONFIG.model,
      messages: [
        { role: "system", content: systemInstructions },
        { role: "user", content: userText },
      ],
      stream: false,
      options: {
        temperature: AI_CONFIG.temperature,
        num_predict: 120,
      },
    };

    if (jsonSchema) {
      body.format = jsonSchema;
    }

    const response = await fetch(`${AI_CONFIG.endpoint}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`HTTP_ERROR_${response.status}`);
    }

    const data = await response.json();
    return data?.message?.content ?? "";
  } finally {
    clearTimeout(timeoutId);
  }
}

export async function parseTaskFromText(userText) {
  const today = new Date().toLocaleDateString("en-CA");
  const weekday = new Date().toLocaleDateString("uk-UA", { weekday: "long" });
  const enrichedInput = `Поточна дата: ${today} (${weekday}).\nТекст користувача: ${userText}`;

  const rawContent = await askOllama(
    ai1PromptTemplate,
    enrichedInput,
    TASK_SCHEMA,
  );
  const parsed = JSON.parse(rawContent);

  return {
    title: typeof parsed.title === "string" ? parsed.title.trim() : "",
    deadline: typeof parsed.deadline === "string" ? parsed.deadline.trim() : "",
  };
}