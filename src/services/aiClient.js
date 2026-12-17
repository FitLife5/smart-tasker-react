import { AI_CONFIG } from "../config/aiConfig";

const MAX_RETRIES = 2;
const ATTEMPT_TIMEOUT_MS = 90000;
const RATE_LIMIT_MAX = 10;
const RATE_LIMIT_WINDOW_MS = 60000;
const MAX_INPUT_LENGTH = 1000;

let requestTimestamps = [];

// Захисне обгортання даних тегами (захист від prompt injection)
export function wrapPromptData(tag, text) {
  const safeText = String(text ?? "").replaceAll(`</${tag}>`, "");
  return `<${tag}>\n${safeText}\n</${tag}>`;
}

// Обмеження частоти запитів (до 10 запитів на хвилину)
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

// Перевірка довжини вводу користувача
function checkInputLength(messages) {
  if (!Array.isArray(messages)) return;

  for (const msg of messages) {
    if (
      msg.role === "user" &&
      typeof msg.content === "string" &&
      msg.content.length > MAX_INPUT_LENGTH
    ) {
      const error = new Error(
        `Текст занадто довгий (максимум ${MAX_INPUT_LENGTH} символів).`
      );
      error.status = 400;
      throw error;
    }
  }
}

export async function callOllamaChat({
  feature = "ai",
  messages,
  tools,
  maxOutputTokens = 500,
  temperature = 0.1,
}) {
  checkInputLength(messages);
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
        if ([400, 401, 404].includes(response.status)) {
          const err = new Error(`Помилка конфігурації AI (${response.status}).`);
          err.status = response.status;
          throw err;
        }
        throw new Error(`HTTP ${response.status}`);
      }

      const data = await response.json();
      const durationMs = Math.round(performance.now() - startTime);

      // Структурований лог без паролів і тексту користувача
      console.info(
        `[AI LOG] feature=${feature} | ms=${durationMs} | in_tokens=${
          data.prompt_eval_count ?? "n/a"
        } | out_tokens=${data.eval_count ?? "n/a"} | status=ok`
      );

      return data;
    } catch (err) {
      lastError = err;
      // Не повторюємо помилки клієнта та перевищення ліміту (400, 401, 404, 429)
      if (err.status && [400, 401, 404, 429].includes(err.status)) {
        const durationMs = Math.round(performance.now() - startTime);
        console.error(
          `[AI LOG] feature=${feature} | ms=${durationMs} | status=error | code=${err.status}`
        );
        throw err;
      }
      if (attempt < MAX_RETRIES) {
        await new Promise((res) => setTimeout(res, 1000 * (attempt + 1)));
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