import { apiRequest } from "./client.js";

const dateRange = (from, to) => {
  const params = new URLSearchParams();
  if (from) params.set("from", from);
  if (to) params.set("to", to);
  const query = params.toString();
  return query ? `?${query}` : "";
};

export const authAPI = {
  getCsrf: () => apiRequest("/auth/csrf", { skipAuthRefresh: true }),
  getMe: () => apiRequest("/auth/me"),
  login: (body) => apiRequest("/auth/login", { method: "POST", body, skipAuthRefresh: true }),
  register: (body) => apiRequest("/auth/register", { method: "POST", body, skipAuthRefresh: true }),
  logout: () => apiRequest("/auth/logout", { method: "POST", skipAuthRefresh: true }),
  refresh: () => apiRequest("/auth/refresh", { method: "POST", skipAuthRefresh: true }),
};

export const todoAPI = {
  getLists: () => apiRequest("/lists"),
  createList: (body) => apiRequest("/lists", { method: "POST", body }),
  updateList: (id, body) => apiRequest(`/lists/${id}`, { method: "PATCH", body }),
  deleteList: (id) => apiRequest(`/lists/${id}`, { method: "DELETE" }),
  toggleAll: (id) => apiRequest(`/lists/${id}/toggle-all`, { method: "POST" }),
  getTasks: () => apiRequest("/tasks"),
  createTask: (body) => apiRequest("/tasks", { method: "POST", body }),
  updateTask: (id, body) => apiRequest(`/tasks/${id}`, { method: "PATCH", body }),
  deleteTask: (id) => apiRequest(`/tasks/${id}`, { method: "DELETE" }),
  toggleTask: (id) => apiRequest(`/tasks/${id}/toggle`, { method: "POST" }),
  deleteCompleted: () => apiRequest("/tasks/completed", { method: "DELETE" }),
  addSubtask: (id, body) => apiRequest(`/tasks/${id}/subtasks`, { method: "POST", body }),
  updateSubtask: (taskId, subtaskId, body) =>
    apiRequest(`/tasks/${taskId}/subtasks/${subtaskId}`, { method: "PATCH", body }),
};

export const habitAPI = {
  getHabits: (from, to) => apiRequest(`/habits${dateRange(from, to)}`),
  createHabit: (body) => apiRequest("/habits", { method: "POST", body }),
  updateHabit: (id, body) => apiRequest(`/habits/${id}`, { method: "PATCH", body }),
  deleteHabit: (id) => apiRequest(`/habits/${id}`, { method: "DELETE" }),
  setEntry: (id, date, value) =>
    apiRequest(`/habits/${id}/entries/${date}`, { method: "PUT", body: { value } }),
  setNote: (id, date, note) =>
    apiRequest(`/habits/${id}/entries/${date}/note`, { method: "PUT", body: { note } }),
};

export const calendarAPI = {
  getTasks: (from, to) => apiRequest(`/calendar${dateRange(from, to)}`),
};
