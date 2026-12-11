import { useState } from "react";

function getInitialValues(task) {
  return {
    title: task?.title ?? "",
    deadline: task?.deadline?.slice(0, 10) ?? "",
    status: task?.status ?? "нове",
    notes: task?.notes ?? "",
  };
}

function TaskForm({ editingTask, isSaving, isDisabled, onCancel, onSubmit }) {
  const [values, setValues] = useState(() => getInitialValues(editingTask));
  const [validationMessage, setValidationMessage] = useState("");

 function handleChange(event) {
    const { name, value } = event.target;
    if (validationMessage) {
      setValidationMessage("");
    }
    setValues((currentValues) => ({ ...currentValues, [name]: value }));
  }

  function handleSubmit(event) {
    event.preventDefault();

    const title = values.title.trim();
    if (!title) {
      setValidationMessage("Вкажіть назву завдання.");
      return;
    }

    if (!values.deadline) {
      setValidationMessage("Оберіть дедлайн.");
      return;
    }if (!values.deadline) {
      setValidationMessage("Оберіть дедлайн.");
      return;
    }

    const today = new Date().toLocaleDateString("en-CA");
    if (values.deadline < today) {
      setValidationMessage("Дедлайн не може бути в минулому.");
      return;
    }

    setValidationMessage("");
    onSubmit({
      title,
      deadline: values.deadline,
      status: values.status,
      notes: values.notes.trim(),
    });
  }

  function handleCancel() {
    setValidationMessage("");
    setValues(getInitialValues(null));
    onCancel();
  }

  return (
    <form className="task-form" onSubmit={handleSubmit}>
      <label className="field">
        <span>Назва завдання</span>
        <input
          autoComplete="off"
          disabled={isDisabled}
          name="title"
          onChange={handleChange}
          placeholder="Наприклад, підготувати звіт"
          value={values.title}
        />
      </label>

      <div className="form-row">
        <label className="field">
          <span>Дедлайн</span>
          <input
            disabled={isDisabled}
            name="deadline"
            onChange={handleChange}
            type="date"
            value={values.deadline}
          />
        </label>

        <label className="field">
          <span>Статус</span>
       <select
            disabled={isDisabled}
            name="status"
            onChange={handleChange}
            value={values.status}
          >
            <option value="нове">Нове</option>
            <option value="в роботі">В роботі</option>
            <option value="виконано">Виконано</option>
          </select>
        </label>
      </div>

      <label className="field">
        <span>Нотатки <span className="optional">(необов’язково)</span></span>
        <textarea
          disabled={isDisabled}
          name="notes"
          onChange={handleChange}
          placeholder="Додайте деталі або нагадування"
          rows="3"
          value={values.notes}
        />
      </label>

      {validationMessage && (
        <p className="form-error" role="alert">
          {validationMessage}
        </p>
      )}

      <div className="form-actions">
        {editingTask && (
          <button
            className="button button-secondary"
            disabled={isSaving || isDisabled}
            onClick={handleCancel}
            type="button"
          >
            Скасувати
          </button>
        )}
        <button
          className="button button-primary"
          disabled={isSaving || isDisabled}
          type="submit"
        >
          {isSaving
            ? "Зберігаємо…"
            : editingTask
              ? "Зберегти зміни"
              : "Додати завдання"}
        </button>
      </div>
    </form>
  );
}

export default TaskForm;
