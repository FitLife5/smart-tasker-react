import { AI_CONFIG } from "../config/aiConfig.js";

export async function askOllama(systemInstructions, userText, jsonSchema = null) {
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