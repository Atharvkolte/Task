const BASE_URL = "http://localhost:8000/api";

// Always fetch a fresh CSRF token — never cache in memory
async function getCsrfToken() {
  const response = await fetch(`${BASE_URL}/auth/csrf`, {
    method: "GET",
    credentials: "include",
  });

  if (!response.ok) {
    throw new Error("Unable to obtain CSRF token");
  }

  const data = await response.json();

  if (!data.csrf_token) {
    throw new Error("CSRF token missing from server response");
  }

  return data.csrf_token;
}

// Common API request function
async function apiRequest(endpoint, options = {}) {
  const method = (options.method || "GET").toUpperCase();

  const headers = {
    ...options.headers,
  };

  if (options.body && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }

  if (["POST", "PUT", "PATCH", "DELETE"].includes(method)) {
    const csrfToken = await getCsrfToken();
    headers["X-CSRF-Token"] = csrfToken;
  }

  const response = await fetch(`${BASE_URL}${endpoint}`, {
    ...options,
    method,
    headers,
    credentials: "include",
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.detail || "Something went wrong");
  }

  return data;
}

// Authentication APIs
export const authAPI = {
  register: (userData) =>
    apiRequest("/auth/register", {
      method: "POST",
      body: JSON.stringify(userData),
    }),

  login: (userData) =>
    apiRequest("/auth/login", {
      method: "POST",
      body: JSON.stringify(userData),
    }),

  getMe: () => apiRequest("/auth/me"),

  logout: () =>
    apiRequest("/auth/logout", {
      method: "POST",
    }),

  refresh: () =>
    apiRequest("/auth/refresh", {
      method: "POST",
    }),
};