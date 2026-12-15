export const AI_CONFIG = {
  endpoint: import.meta.env.VITE_OLLAMA_URL || "http://localhost:11434",
  model: import.meta.env.VITE_OLLAMA_MODEL || "llama3.2",
  embeddingModel: "embeddinggemma",
  timeoutMs: 30000,
};