import { AI_CONFIG } from "../config/aiConfig";

const MAX_RETRIES = 2;
const ATTEMPT_TIMEOUT_MS = 90000;
const RATE_LIMIT_MAX = 10;
const RATE_LIMIT_WINDOW_MS = 60000;

let requestTimestamps = [];

// Обмеження частоти запитів (Rate Limiting: до 10 запитів на хвилину)
function checkRateLimit() {
  const now = Date.now();
  requestTimestamps = requestTimestamps.filter(
    (time) => now - time < RATE_LIMIT_WINDOW_MS
  );
  if (requestTimestamps.length >= RATE_LIMIT_MAX) {
    const error = new Error("Забагато запитів, спробуйте за хвилину.");
    error.status = 429;
    throw error;
  }
  requestTimestamps.push(now);
}

// Захисне обгортання даних тегами (Prompt Injection Protection)
export function wrapPromptData(tag, text) {
  const safeText = String(text ?? "").replaceAll(`</${tag}>`, "");
  return `<${tag}>\n${safeText}\n</${tag}>`;
}

// Надійний виклик Ollama з таймаутом, повторними спробами та структурованим логуванням
export async function callOllamaChat({
  feature = "ai",
  messages,
  tools,
  maxOutputTokens = 500,
  temperature = 0.1,
}) {
  checkRateLimit();

  const startTime = performance.now();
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
        // Помилки 400, 401, 404 не повторюємо
        if ([400, 401, 404].includes(response.status)) {
          const err = new Error(`Помилка конфігурації AI (${response.status}).`);
          err.status = response.status;
          throw err;
        }
        throw new Error(`HTTP ${response.status}`);
      }

      const data = await response.json();
      const durationMs = Math.round(performance.now() - startTime);

      // Структурований лог (без тексту користувача та секретів)
      console.info(
        `[AI LOG] feature=${feature} | ms=${durationMs} | in_tokens=${
          data.prompt_eval_count ?? "n/a"
        } | out_tokens=${data.eval_count ?? "n/a"} | status=ok`
      );

      return data;
    } catch (err) {
      lastError = err;
      if (err.status && [400, 401, 404, 429].includes(err.status)) {
        throw err;
      }
      if (attempt < MAX_RETRIES) {
        const delayMs = 1000 * (attempt + 1);
        await new Promise((res) => setTimeout(res, delayMs));
      }
    } finally {
      clearTimeout(timer);
    }
  }

  const durationMs = Math.round(performance.now() - startTime);
  console.error(
    `[AI LOG] feature=${feature} | ms=${durationMs} | status=error | reason=${
      lastError?.message || "unknown"
    }`
  );

  const serviceError = new Error(
    "AI-функція тимчасово недоступна, решта застосунку працює."
  );
  serviceError.status = 503;
  throw serviceError;
}