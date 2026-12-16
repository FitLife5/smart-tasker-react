export const AI_CONFIG = {
  endpoint: import.meta.env.VITE_OLLAMA_URL || "http://localhost:11434",
  model: import.meta.env.VITE_OLLAMA_MODEL || "qwen3:4b-instruct",
  embeddingModel: "embeddinggemma",
  timeoutMs: 60000,
};