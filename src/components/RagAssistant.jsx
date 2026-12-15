import { useState } from "react";
import { askRagAssistant, reindexAllTasks } from "../services/ragService";

export default function RagAssistant({ tasks }) {
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [sources, setSources] = useState([]);
  const [loading, setLoading] = useState(false);
  const [reindexing, setReindexing] = useState(false);
  const [error, setError] = useState("");

  const handleReindex = async () => {
    setReindexing(true);
    setError("");
    try {
      await reindexAllTasks(tasks);
      alert(`Проіндексовано завдань: ${tasks.length}`);
    } catch (err) {
      setError(err.message || "Помилка індексації записів");
    } finally {
      setReindexing(false);
    }
  };

  const handleAsk = async (e) => {
    e.preventDefault();
    if (!question.trim()) return;

    setLoading(true);
    setError("");
    setAnswer("");
    setSources([]);

    try {
      const result = await askRagAssistant(question.trim());
      setAnswer(result.answer);
      setSources(result.sources);
    } catch (err) {
      setError(err.message || "Помилка під час пошуку або генерації відповіді");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ border: "1px solid #444", borderRadius: "8px", padding: "16px", marginTop: "20px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
        <h3 style={{ margin: 0 }}>AI-помічник за моїми завданнями (RAG)</h3>
        <button type="button" onClick={handleReindex} disabled={reindexing || loading}>
          {reindexing ? "Індексація..." : "Переіндексувати всі завдання"}
        </button>
      </div>

      <form onSubmit={handleAsk} style={{ display: "flex", gap: "8px" }}>
        <input
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Наприклад: Які завдання з англійської ще не виконано?"
          style={{ flex: 1, padding: "8px" }}
        />
        <button type="submit" disabled={loading || !question.trim()}>
          {loading ? "Пошук..." : "Запитати"}
        </button>
      </form>

      {error && <p style={{ color: "#ff6b6b", marginTop: "10px" }}>{error}</p>}

      {answer && (
        <div style={{ marginTop: "14px", padding: "12px", background: "#e5fafd", borderRadius: "6px" }}>
          <strong>Відповідь AI:</strong>
          <p style={{ margin: "6px 0 12px 0", whiteSpace: "pre-line" }}>{answer}</p>

          {sources.length > 0 && (
            <div style={{ fontSize: "0.9em", color: "#aaaaaa" }}>
              <strong>Знайдені джерела (top-{sources.length}):</strong>
              <ul style={{ margin: "6px 0 0 18px" }}>
                {sources.map((src, index) => (
                  <li key={src.record_id}>
                    [{index + 1}] {src.content} (схожість: {(src.similarity * 100).toFixed(1)}%)
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}