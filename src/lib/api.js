import { authClient } from "./auth-client";

const API_URL = (process.env.NEXT_PUBLIC_SERVER_URL || "http://localhost:4000").replace(/\/+$/, "");

export class ApiError extends Error {
  constructor(message, status = 0, details = undefined) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.details = details;
  }
}

let cachedToken = null;
let cachedTokenExp = 0;

/** Drop the in-memory JWT cache (call on login, logout and role changes). */
export function clearApiToken() {
  cachedToken = null;
  cachedTokenExp = 0;
}

function tokenExpiry(token) {
  try {
    const base64 = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const payload = JSON.parse(atob(base64));
    return payload?.exp ? payload.exp * 1000 : 0;
  } catch {
    return 0;
  }
}

async function getApiToken(force = false) {
  const now = Date.now();
  if (!force && cachedToken && cachedTokenExp - 30_000 > now) return cachedToken;
  try {
    const { data, error } = await authClient.token();
    if (error || !data?.token) {
      clearApiToken();
      throw new ApiError("Please log in to continue.", 401);
    }
    cachedToken = data.token;
    cachedTokenExp = tokenExpiry(cachedToken) || now + 5 * 60 * 1000;
    return cachedToken;
  } catch (error) {
    clearApiToken();
    if (error instanceof ApiError) throw error;
    throw new ApiError("Please log in to continue.", 401);
  }
}

/**
 * Central API client. Attaches a fresh BetterAuth JWT, retries exactly once on
 * 401 with a newly fetched token, and NEVER signs the user out automatically.
 */
export async function apiRequest(path, { method = "GET", body, auth = true, signal, headers } = {}) {
  let token = null;
  if (auth) token = await getApiToken(false);

  const run = async (bearer) => {
    const finalHeaders = { Accept: "application/json", ...(headers || {}) };
    if (bearer) finalHeaders.Authorization = `Bearer ${bearer}`;
    if (body !== undefined) finalHeaders["Content-Type"] = "application/json";

    let response;
    try {
      response = await fetch(`${API_URL}${path}`, {
        method,
        headers: finalHeaders,
        body: body !== undefined ? JSON.stringify(body) : undefined,
        signal,
      });
    } catch (error) {
      if (error?.name === "AbortError") throw error;
      throw new ApiError("We couldn't reach the Bechedaw server. Please check your connection and try again.", 0);
    }

    let payload = null;
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }
    return { response, payload };
  };

  let { response, payload } = await run(token);

  if (response.status === 401 && auth) {
    // Token may have expired or been rotated — fetch a fresh one and retry once.
    try {
      token = await getApiToken(true);
    } catch (error) {
      throw error instanceof ApiError ? error : new ApiError("Please log in to continue.", 401);
    }
    ({ response, payload } = await run(token));
  }

  if (!response.ok || payload?.success === false) {
    const message =
      payload?.message ||
      (response.status === 429
        ? "Too many requests. Please wait a moment and try again."
        : `Something went wrong (error ${response.status}). Please try again.`);
    throw new ApiError(message, response.status, payload?.details);
  }

  return payload;
}

export const api = {
  get: (path, opts = {}) => apiRequest(path, { ...opts, method: "GET" }),
  post: (path, body, opts = {}) => apiRequest(path, { ...opts, method: "POST", body }),
  patch: (path, body, opts = {}) => apiRequest(path, { ...opts, method: "PATCH", body }),
  delete: (path, body, opts = {}) => apiRequest(path, { ...opts, method: "DELETE", body }),
};

export function buildQuery(params = {}) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === "") continue;
    search.set(key, String(value));
  }
  const qs = search.toString();
  return qs ? `?${qs}` : "";
}

export { API_URL };
