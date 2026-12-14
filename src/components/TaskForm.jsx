import { useState } from "react";
import { parseTaskFromText } from "../services/aiService.js";
import { validateTask } from "../utils/taskHelpers.js";

const STATUS_OPTIONS = [
  { value: "planned", label: "Заплановано" },
  { value: "in_progress", label: "У роботі" },
  { value: "done", label: "Виконано" },
];

function createInitialValues(editingTask) {
  return {
    title: editingTask?.title ?? "",
    deadline: editingTask?.deadline ?? "",
    status: editingTask?.status ?? "planned",
    notes: editingTask?.notes ?? "",
  };
}

function normalizeValidationErrors(values) {
  // Викликаємо validateTask із taskHelpers.js (як вимагає Крок 7)
  const rawResult = validateTask ? validateTask(values) : {};
  const sourceErrors = rawResult?.errors ?? rawResult ?? {};

  const fieldErrors = {};
  if (!values.title.trim()) {
    fieldErrors.title = sourceErrors.title || "Введіть назву завдання.";
  }

  const today = new Date().toLocaleDateString("en-CA");
  if (!values.deadline) {
    fieldErrors.deadline = sourceErrors.deadline || "Оберіть дату дедлайну.";
  } else if (values.deadline < today) {
    fieldErrors.deadline =
      sourceErrors.deadline || "Дедлайн не може бути в минулому.";
  }

  return fieldErrors;
}

function getAiErrorMessage(error) {
  if (error?.name === "AbortError") {
    return "Модель не встигла відповісти вчасно (таймаут). Спробуйте ще раз.";
  }

  if (error instanceof SyntaxError) {
    return "AI повернув некоректний формат відповіді. Спробуйте перефразувати запит.";
  }

  return "AI-функція тимчасово недоступна (перевірте, чи запущено Ollama).";
}

function TaskForm({
  editingTask,
  isDisabled,
  isSaving,
  onCancel,
  onSubmit,
}) {
  const [values, setValues] = useState(() => createInitialValues(editingTask));
  const [errors, setErrors] = useState({});

  // Стан для AI-1 (швидке заповнення з вільного тексту)
  const [aiPromptText, setAiPromptText] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiStatusMessage, setAiStatusMessage] = useState("");

  function handleChange(event) {
    const { name, value } = event.target;
    setValues((currentValues) => ({ ...currentValues, [name]: value }));
    setErrors((currentErrors) => {
      if (!currentErrors[name]) {
        return currentErrors;
      }

      const nextErrors = { ...currentErrors };
      delete nextErrors[name];
      return nextErrors;
    });
  }

  async function handleAiFill() {
    if (!aiPromptText.trim()) {
      setAiStatusMessage(
        "Введіть опис завдання для AI (наприклад: Здати звіт у п’ятницю)."
      );
      return;
    }

    setAiLoading(true);
    setAiStatusMessage("");
    setErrors({});

    try {
      const aiResult = await parseTaskFromText(aiPromptText);

      const updatedValues = {
        ...values,
        title: aiResult.title || values.title,
        deadline: aiResult.deadline || "",
      };
      setValues(updatedValues);

      const validationErrors = normalizeValidationErrors(updatedValues);
      if (Object.keys(validationErrors).length > 0) {
        setErrors(validationErrors);
        setAiStatusMessage(
          "AI заповнив дані, але деякі поля потребують уточнення перед збереженням."
        );
      } else {
        setAiStatusMessage(
          "AI заповнив поля. Перевірте їх і натисніть «Додати завдання»."
        );
      }
    } catch (error) {
      setAiStatusMessage(getAiErrorMessage(error));
    } finally {
      setAiLoading(false);
    }
  }

  function handleSubmit(event) {
    event.preventDefault();

    const nextErrors = normalizeValidationErrors(values);
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    onSubmit({
      title: values.title.trim(),
      deadline: values.deadline,
      status: values.status,
      notes: values.notes.trim(),
    });
  }

  const busy = isDisabled || isSaving;

  return (
    <form className="task-form" onSubmit={handleSubmit} noValidate>
      {!editingTask && (
        <div
          className="field"
          style={{
            padding: "12px",
            borderRadius: "10px",
            background: "#f8fafc",
            border: "1px solid #e2e8f0",
          }}
        >
          <label htmlFor="ai-prompt">Швидке заповнення через AI</label>
          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
            <input
              id="ai-prompt"
              type="text"
              value={aiPromptText}
              onChange={(e) => setAiPromptText(e.target.value)}
              placeholder="Наприклад: Здати звіт з практики завтра"
              disabled={busy || aiLoading}
              style={{ flex: 1, minWidth: "200px" }}
            />
            <button
              className="button button-secondary"
              type="button"
              onClick={handleAiFill}
              disabled={busy || aiLoading}
            >
              {aiLoading ? "AI аналізує..." : "Заповнити з AI"}
            </button>
          </div>
          {aiStatusMessage && (
            <p className="field-error" role="status" style={{ marginTop: "6px" }}>
              {aiStatusMessage}
            </p>
          )}
        </div>
      )}

      <div className="field">
        <label htmlFor="task-title">Назва</label>
        <input
          id="task-title"
          name="title"
          type="text"
          value={values.title}
          onChange={handleChange}
          placeholder="Наприклад: Підготувати звіт за тиждень"
          disabled={busy}
          aria-invalid={Boolean(errors.title)}
          aria-describedby={errors.title ? "task-title-error" : undefined}
        />
        {errors.title && (
          <p className="field-error" id="task-title-error" role="alert">
            {errors.title}
          </p>
        )}
      </div>

      <div className="field-row">
        <div className="field">
          <label htmlFor="task-deadline">Дедлайн</label>
          <input
            id="task-deadline"
            name="deadline"
            type="date"
            value={values.deadline}
            onChange={handleChange}
            disabled={busy}
            aria-invalid={Boolean(errors.deadline)}
            aria-describedby={errors.deadline ? "task-deadline-error" : undefined}
          />
          {errors.deadline && (
            <p className="field-error" id="task-deadline-error" role="alert">
              {errors.deadline}
            </p>
          )}
        </div>

        <div className="field">
          <label htmlFor="task-status">Статус</label>
          <select
            id="task-status"
            name="status"
            value={values.status}
            onChange={handleChange}
            disabled={busy}
          >
            {STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="field">
        <label htmlFor="task-notes">Нотатки</label>
        <textarea
          id="task-notes"
          name="notes"
          rows="3"
          value={values.notes}
          onChange={handleChange}
          placeholder="Короткий контекст або наступний крок"
          disabled={busy}
        />
      </div>

      <div className="form-actions">
        <button className="button button-primary" type="submit" disabled={busy}>
          {isSaving
            ? "Зберігаємо..."
            : editingTask
              ? "Зберегти зміни"
              : "Додати завдання"}
        </button>

        {editingTask && (
          <button
            className="button button-secondary"
            type="button"
            onClick={onCancel}
            disabled={isSaving}
          >
            Скасувати
          </button>
        )}
      </div>
    </form>
  );
}

export default TaskForm;