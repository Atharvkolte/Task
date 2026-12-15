import { apiRequest } from "./client.js";

export function getCsrf() {
  return apiRequest("/auth/csrf", { method: "GET", skipAuthRefresh: true });
}

export function getMe() {
  return apiRequest("/auth/me", { method: "GET" });
}

export function login({ email, password }) {
  return apiRequest("/auth/login", {
    method: "POST",
    body: { email, password },
    skipAuthRefresh: true,
  });
}

export function register({ email, password, name }) {
  // Backend currently accepts email + password. `name` is accepted if backend supports it;
  // extra fields are ignored by the backend schema if configured, but we keep payload minimal+compatible.
  const body = { email, password };
  if (name) body.name = name;
  return apiRequest("/auth/register", {
    method: "POST",
    body,
    skipAuthRefresh: true,
  });
}

export function logout() {
  return apiRequest("/auth/logout", {
    method: "POST",
    skipAuthRefresh: true,
  });
}

export function refreshSession() {
  return apiRequest("/auth/refresh", {
    method: "POST",
    skipAuthRefresh: true,
  });
}
