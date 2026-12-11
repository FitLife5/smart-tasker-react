export function validateTask(task) {
  if (!task || !task.title || task.title.trim() === '') {
    return { isValid: false, error: 'Назва завдання обов’язкова' };
  }
  if (!task.deadline) {
    return { isValid: false, error: 'Дедлайн обов’язковий' };
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const deadlineDate = new Date(task.deadline);
  deadlineDate.setHours(0, 0, 0, 0);

  if (deadlineDate < today) {
    return { isValid: false, error: 'Дедлайн не може бути в минулому' };
  }

  return { isValid: true, error: null };
}

export function sortTasksByDeadline(tasks) {
  return [...tasks].sort((a, b) => new Date(a.deadline) - new Date(b.deadline));
}