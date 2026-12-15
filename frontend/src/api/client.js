const API_BASE = (import.meta.env.VITE_API_BASE_URL || "/api").replace(/\/$/, "");

const CSRF_COOKIE_NAME = "taskly_csrf";
const CSRF_HEADER_NAME = "X-CSRF-Token";

function getCookie(name) {
  const parts = document.cookie ? document.cookie.split("; ") : [];
  for (const part of parts) {
    const [k, ...rest] = part.split("=");
    if (k === name) return decodeURIComponent(rest.join("="));
  }
  return null;
}

async function parseResponse(res) {
  const text = await res.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

function getErrorMessage(data, fallback) {
  if (!data) return fallback;
  if (typeof data === "string") return data;
  if (typeof data.detail === "string") return data.detail;
  if (Array.isArray(data.detail)) {
    // FastAPI validation errors
    const first = data.detail[0];
    if (first?.msg) return first.msg;
  }
  if (typeof data.message === "string") return data.message;
  return fallback;
}

export class ApiError extends Error {
  constructor(message, status, data) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
  }
}

async function ensureCsrf() {
  const existing = getCookie(CSRF_COOKIE_NAME);
  if (existing) return existing;

  const res = await fetch(`${API_BASE}/auth/csrf`, {
    method: "GET",
    credentials: "include",
  });
  const data = await parseResponse(res);
  if (!res.ok) {
    throw new ApiError(
      getErrorMessage(data, "Failed to initialize session"),
      res.status,
      data
    );
  }
  return data?.csrf_token || getCookie(CSRF_COOKIE_NAME);
}

export async function apiRequest(path, options = {}, _retry = true) {
  const {
    method = "GET",
    body,
    headers = {},
    skipAuthRefresh = false,
    ...rest
  } = options;

  const upperMethod = method.toUpperCase();
  const isSafe = ["GET", "HEAD", "OPTIONS"].includes(upperMethod);
  const finalHeaders = { ...headers };

  if (body !== undefined && !finalHeaders["Content-Type"]) {
    finalHeaders["Content-Type"] = "application/json";
  }

  if (!isSafe) {
    const csrf = await ensureCsrf();
    if (csrf) finalHeaders[CSRF_HEADER_NAME] = csrf;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    method: upperMethod,
    credentials: "include",
    headers: finalHeaders,
    body: body !== undefined ? JSON.stringify(body) : undefined,
    ...rest,
  });

  // Attempt one refresh on 401 (except for auth endpoints that would loop)
  if (
    res.status === 401 &&
    _retry &&
    !skipAuthRefresh &&
    !path.startsWith("/auth/login") &&
    !path.startsWith("/auth/register") &&
    !path.startsWith("/auth/refresh") &&
    !path.startsWith("/auth/csrf")
  ) {
    const refreshed = await tryRefresh();
    if (refreshed) {
      return apiRequest(path, options, false);
    }
  }

  const data = await parseResponse(res);
  if (!res.ok) {
    throw new ApiError(getErrorMessage(data, "Request failed"), res.status, data);
  }
  return data;
}

async function tryRefresh() {
  try {
    const csrf = getCookie(CSRF_COOKIE_NAME) || (await ensureCsrf());
    const res = await fetch(`${API_BASE}/auth/refresh`, {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        [CSRF_HEADER_NAME]: csrf,
      },
    });
    return res.ok;
  } catch {
    return false;
  }
}

export { API_BASE };
