import { useCallback, useEffect, useState } from "react";
import TaskForm from "./components/TaskForm.jsx";
import TaskList from "./components/TaskList.jsx";
import { supabase } from "./lib/supabaseClient.js";
import { askOllama } from "./services/aiService.js";
import ai1Prompt from "../Prompts/ai1-system.txt?raw";
import "./App.css";

const TASK_FIELDS = "id, title, deadline, status, notes";

function getErrorMessage(error) {
  if (error?.code === "PGRST116") {
    return "Завдання не знайдено. Можливо, воно вже було видалене.";
  }

  if (typeof error?.message === "string") {
    return error.message;
  }

  return "Сталася неочікувана помилка. Спробуйте ще раз.";
}

function sortTasks(tasks) {
  return [...tasks].sort((first, second) =>
    (first.deadline ?? "").localeCompare(second.deadline ?? ""),
  );
}

async function fetchTasks() {
  const { data, error } = await supabase
    .from("tasks")
    .select(TASK_FIELDS)
    .order("deadline", { ascending: true });

  if (error) {
    throw error;
  }

  return data ?? [];
}

function App() {
  const [tasks, setTasks] = useState([]);
  const [editingTask, setEditingTask] = useState(null);
  const [loading, setLoading] = useState(Boolean(supabase));
  const [saving, setSaving] = useState(false);
  const [deletingTaskId, setDeletingTaskId] = useState(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [formVersion, setFormVersion] = useState(0);

  // Тимчасовий стан для перевірки промпту на 3 прикладах (Крок 5)
  const [aiTestReply, setAiTestReply] = useState("");
  const [aiTesting, setAiTesting] = useState(false);

  async function handleTestAi() {
    setAiTesting(true);
    setAiTestReply("Тестуємо 3 приклади...");

    const today = new Date().toLocaleDateString("en-CA");
    const weekday = new Date().toLocaleDateString("uk-UA", { weekday: "long" });
    const examples = [
      "Підготувати звіт з практики на завтра",
      "Купити хліб сьогодні",
      "Треба якось доробити проєкт",
    ];

    try {
      const results = [];
      for (const text of examples) {
        const promptInput = `Поточна дата: ${today} (${weekday}).\nТекст користувача: ${text}`;
        const reply = await askOllama(ai1Prompt, promptInput);
        console.log(`Вхід: "${text}" -> Відповідь:`, reply);
        results.push(`"${text}" => ${reply}`);
      }
      setAiTestReply(results.join(" | "));
    } catch (error) {
      setAiTestReply(`Помилка: ${error.message}`);
    } finally {
      setAiTesting(false);
    }
  }

  const loadTasks = useCallback(async () => {
    if (!supabase) {
      return;
    }

    try {
      const data = await fetchTasks();
      setErrorMessage("");
      setTasks(data);
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!supabase) {
      return undefined;
    }

    let active = true;
    fetchTasks()
      .then((data) => {
        if (active) {
          setTasks(data);
          setErrorMessage("");
        }
      })
      .catch((error) => {
        if (active) {
          setErrorMessage(getErrorMessage(error));
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  async function handleSave(taskValues) {
    if (!supabase) {
      return;
    }

    setSaving(true);
    setErrorMessage("");

    try {
      const request = editingTask
        ? supabase
            .from("tasks")
            .update(taskValues)
            .eq("id", editingTask.id)
            .select(TASK_FIELDS)
            .single()
        : supabase.from("tasks").insert(taskValues).select(TASK_FIELDS).single();

      const { data, error } = await request;

      if (error) {
        throw error;
      }

      setTasks((currentTasks) =>
        sortTasks([
          ...currentTasks.filter((task) => task.id !== data.id),
          data,
        ]),
      );
      setEditingTask(null);
      setFormVersion((version) => version + 1);
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(task) {
    if (!supabase || !window.confirm(`Видалити завдання «${task.title}»?`)) {
      return;
    }

    setDeletingTaskId(task.id);
    setErrorMessage("");

    try {
      const { error } = await supabase.from("tasks").delete().eq("id", task.id);

      if (error) {
        throw error;
      }

      setTasks((currentTasks) =>
        currentTasks.filter((currentTask) => currentTask.id !== task.id),
      );

      if (editingTask?.id === task.id) {
        setEditingTask(null);
      }
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    } finally {
      setDeletingTaskId(null);
    }
  }

  async function handleReload() {
    setLoading(true);
    await loadTasks();
  }

  return (
    <main className="app-shell">
      <header className="app-header">
        <a className="brand" href="/" aria-label="SmartTasker — головна">
          <span className="brand-mark" aria-hidden="true">
            ✓
          </span>
          <span>SmartTasker</span>
        </a>
        <p className="header-note">Ваш день — під контролем</p>
      </header>

      {/* Тимчасова кнопка перевірки промпту AI-1 (видалити в Кроці 8) */}
      <div
        className="notice"
        style={{ display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" }}
      >
        <button
          className="button button-secondary"
          type="button"
          onClick={handleTestAi}
          disabled={aiTesting}
        >
          {aiTesting ? "Тестуємо 3 приклади..." : "Тест AI (3 приклади)"}
        </button>
        {aiTestReply && <span>{aiTestReply}</span>}
      </div>

      <section className="welcome">
        <div>
          <p className="eyebrow">ПЛАНУЙТЕ З ЛЕГКІСТЮ</p>
          <h1>Справи під контролем.</h1>
          <p className="welcome-copy">
            Записуйте важливе, стежте за дедлайнами та рухайтеся вперед.
          </p>
        </div>
        <div className="task-count" aria-label={`Завдань: ${tasks.length}`}>
          <span className="task-count-number">{tasks.length}</span>
          <span className="task-count-label">завдань</span>
        </div>
      </section>

      {!supabase && (
        <div className="notice notice-error" role="alert">
          Додайте <code>VITE_SUPABASE_URL</code> і{" "}
          <code>VITE_SUPABASE_ANON_KEY</code> у файл <code>.env</code>, щоб
          підключити список завдань.
        </div>
      )}

      {errorMessage && (
        <div className="notice notice-error" role="alert">
          <span>{errorMessage}</span>
          <button className="text-button" type="button" onClick={handleReload}>
            Спробувати знову
          </button>
        </div>
      )}

      <div className="workspace">
        <section className="panel form-panel" aria-labelledby="form-heading">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">{editingTask ? "ОНОВЛЕННЯ" : "НОВИЙ ЗАПИС"}</p>
              <h2 id="form-heading">
                {editingTask ? "Редагувати завдання" : "Додати завдання"}
              </h2>
            </div>
            <span className="heading-icon" aria-hidden="true">
              +
            </span>
          </div>
          <TaskForm
            key={`${formVersion}-${editingTask?.id ?? "new"}`}
            isDisabled={!supabase}
            editingTask={editingTask}
            isSaving={saving}
            onCancel={() => setEditingTask(null)}
            onSubmit={handleSave}
          />
        </section>

        <section className="panel list-panel" aria-labelledby="list-heading">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">ВАШ ПЛАН</p>
              <h2 id="list-heading">Список завдань</h2>
            </div>
            <span className="list-count">{tasks.length}</span>
          </div>

          {!supabase ? (
            <p className="list-message">
              Підключіть Supabase, щоб завантажити завдання.
            </p>
          ) : loading ? (
            <p className="list-message" role="status">
              Завантажуємо завдання…
            </p>
          ) : (
            <TaskList
              deletingTaskId={deletingTaskId}
              onDelete={handleDelete}
              onEdit={setEditingTask}
              tasks={tasks}
            />
          )}
        </section>
      </div>

      <footer className="app-footer">
        <span>Менше хаосу — більше зробленого.</span>
        <span>SmartTasker</span>
      </footer>
    </main>
  );
}

export default App;