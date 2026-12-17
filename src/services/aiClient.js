import { AI_CONFIG } from "../config/aiConfig";

const MAX_RETRIES = 2;
const ATTEMPT_TIMEOUT_MS = 90000;

export async function callOllamaChat({
  feature = "ai",
  messages,
  tools,
  maxOutputTokens = 500,
  temperature = 0.1,
}) {
  let lastError = null;

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), ATTEMPT_TIMEOUT_MS);

    try {
      const response = await fetch(`${AI_CONFIG.endpoint}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: AI_CONFIG.model,
          messages,
          ...(tools ? { tools } : {}),
          stream: false,
          options: {
            temperature,
            repeat_penalty: 1.2,
            num_predict: maxOutputTokens,
          },
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        if ([400, 401, 404].includes(response.status)) {
          const err = new Error(`Помилка конфігурації AI (${response.status}).`);
          err.status = response.status;
          throw err;
        }
        throw new Error(`HTTP ${response.status}`);
      }

      return await response.json();
    } catch (err) {
      lastError = err;
      if (err.status && [400, 401, 404].includes(err.status)) {
        throw err;
      }
      if (attempt < MAX_RETRIES) {
        await new Promise((res) => setTimeout(res, 1000 * (attempt + 1)));
      }
    } finally {
      clearTimeout(timer);
    }
  }

  const serviceError = new Error(
    "AI-функція тимчасово недоступна, решта застосунку працює."
  );
  serviceError.status = 503;
  throw serviceError;
}