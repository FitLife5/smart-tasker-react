const STATUS_LABELS = {
  нове: "Нове",
  "у процесі": "У процесі",
  виконано: "Виконано",
};

function formatDeadline(deadline) {
  const date = new Date(`${deadline}T00:00:00`);

  if (Number.isNaN(date.getTime())) {
    return deadline;
  }

  return new Intl.DateTimeFormat("uk-UA", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

function TaskList({ tasks, deletingTaskId, onEdit, onDelete }) {
  if (tasks.length === 0) {
    return (
      <div className="empty-state">
        <span className="empty-icon" aria-hidden="true">
          ✓
        </span>
        <h3>Поки що тут порожньо</h3>
        <p>Додайте перше завдання — і плануйте день крок за кроком.</p>
      </div>
    );
  }

  return (
    <ul className="task-list">
      {tasks.map((task) => (
        <li className="task-card" key={task.id}>
          <div className="task-card-main">
            <div className="task-title-row">
              <h3>{task.title}</h3>
              <span className={`status-badge status-${task.status.replaceAll(" ", "-")}`}>
                {STATUS_LABELS[task.status] ?? task.status}
              </span>
            </div>
            <p className="task-deadline">
              <span aria-hidden="true">◷</span> До {formatDeadline(task.deadline)}
            </p>
            {task.notes && <p className="task-notes">{task.notes}</p>}
          </div>

          <div className="task-actions">
            <button
              aria-label={`Редагувати завдання: ${task.title}`}
              className="icon-button"
              onClick={() => onEdit(task)}
              type="button"
            >
              Редагувати
            </button>
            <button
              aria-label={`Видалити завдання: ${task.title}`}
              className="icon-button delete-button"
              disabled={deletingTaskId === task.id}
              onClick={() => onDelete(task)}
              type="button"
            >
              {deletingTaskId === task.id ? "Видаляємо…" : "Видалити"}
            </button>
          </div>
        </li>
      ))}
    </ul>
  );
}

export default TaskList;
