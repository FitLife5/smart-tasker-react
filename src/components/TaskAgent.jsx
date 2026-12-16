import { useState } from "react";
import { runTaskAgent } from "../services/agentService";

export default function TaskAgent({ onTasksChanged }) {
  const [requestText, setRequestText] = useState("");
  const [answer, setAnswer] = useState("");
  const [actions, setActions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleRunAgent = async (e) => {
    e.preventDefault();
    if (!requestText.trim()) return;

    setLoading(true);
    setError("");
    setAnswer("");
    setActions([]);

    try {
      const result = await runTaskAgent(requestText.trim());
      setAnswer(result.answer);
      setActions(result.actions);

      // Якщо агент викликав create_task — оновлюємо список завдань у головному вікні
      if (result.actions.some((act) => act.startsWith("create_task")) && onTasksChanged) {
        await onTasksChanged();
      }
    } catch (err) {
      setError(err.message || "Помилка під час роботи AI-агента");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ border: "1px solid #444", borderRadius: "8px", padding: "16px", marginTop: "20px" }}>
      <h3 style={{ margin: "0 0 12px 0" }}>AI-агент планувальника (виклик інструментів)</h3>

      <form onSubmit={handleRunAgent} style={{ display: "flex", gap: "8px" }}>
        <input
          type="text"
          value={requestText}
          onChange={(e) => setRequestText(e.target.value)}
          placeholder="Наприклад: Склади план на тиждень: щодня одне завдання з англійської"
          style={{ flex: 1, padding: "8px" }}
          disabled={loading}
        />
        <button type="submit" disabled={loading || !requestText.trim()}>
          {loading ? "Агент працює..." : "Виконати"}
        </button>
      </form>

      {loading && (
        <p style={{ color: "#aaa", fontSize: "0.9em", marginTop: "10px" }}>
          Агент планує кроки та викликає інструменти (це може тривати до 30–60 секунд)...
        </p>
      )}

      {error && <p style={{ color: "#ff6b6b", marginTop: "10px" }}>{error}</p>}

      {answer && (
        <div style={{ marginTop: "14px", padding: "12px", background: "#1e1e1e", borderRadius: "6px" }}>
          <strong>Відповідь агента:</strong>
          <p style={{ margin: "6px 0 12px 0", whiteSpace: "pre-line" }}>{answer}</p>

          <div style={{ fontSize: "0.9em", color: "#aaa" }}>
            <strong>Виконані дії ({actions.length}):</strong>
            {actions.length === 0 ? (
              <p style={{ margin: "4px 0 0 0" }}>Інструменти не викликалися.</p>
            ) : (
              <ul style={{ margin: "6px 0 0 18px" }}>
                {actions.map((act, idx) => (
                  <li key={idx}>
                    <code>{act}</code>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
}