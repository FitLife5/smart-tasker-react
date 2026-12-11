export function validateTask(task) {
  if (!task || !task.title || task.title.trim() === "") {
    return { isValid: false, error: "Вкажіть назву завдання." };
  }

  if (!task.deadline) {
    return { isValid: false, error: "Оберіть дедлайн." };
  }

  const today = new Date().toLocaleDateString("en-CA");
  if (task.deadline < today) {
    return { isValid: false, error: "Дедлайн не може бути в минулому." };
  }

  return { isValid: true, error: null };
}

export function sortTasksByDeadline(tasks) {
  return [...tasks].sort((first, second) =>
    (first.deadline ?? "").localeCompare(second.deadline ?? ""),
  );
}