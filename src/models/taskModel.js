export function createTask({ id, title, deadline, status = "нове", notes }) {
  return {
    id,
    title,
    deadline,
    status,
    notes,
  };
}
