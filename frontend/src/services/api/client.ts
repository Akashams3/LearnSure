const _envBaseUrl = import.meta.env.VITE_API_BASE_URL;
export const API_BASE_URL =
  _envBaseUrl !== undefined ? _envBaseUrl.replace(/\/+$/, "") : "http://localhost:8000";

export function getAuthToken(): string | null {
  return localStorage.getItem("learnmate_token");
}

export function setAuthToken(token: string): void {
  localStorage.setItem("learnmate_token", token);
}

export function clearAuthToken(): void {
  localStorage.removeItem("learnmate_token");
}

export function authHeaders(): Record<string, string> {
  const token = getAuthToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }
  return headers;
}

/**
 * Shared HTTP client wrapper handling network failures and FastAPI error envelopes.
 */
export async function safeFetch<T = any>(
  endpointOrUrl: string,
  options: RequestInit = {},
  fallbackError = "Request failed"
): Promise<T> {
  const url = endpointOrUrl.startsWith("http")
    ? endpointOrUrl
    : `${API_BASE_URL}${endpointOrUrl.startsWith("/") ? "" : "/"}${endpointOrUrl}`;

  let res: Response;
  try {
    res = await fetch(url, options);
  } catch (networkErr: any) {
    console.error(`[API Network Error] ${options.method || "GET"} ${url}:`, networkErr);
    throw new Error(
      `Cannot connect to backend server at ${API_BASE_URL}. Please verify the backend is running.`
    );
  }

  if (!res.ok) {
    let errorDetail = fallbackError;
    try {
      const errorJson = await res.json();
      if (typeof errorJson.detail === "string") {
        errorDetail = errorJson.detail;
      } else if (Array.isArray(errorJson.detail)) {
        errorDetail = errorJson.detail
          .map((d: any) => `${d.loc ? d.loc.slice(1).join(".") : "field"}: ${d.msg}`)
          .join(", ");
      } else if (errorJson.message) {
        errorDetail = errorJson.message;
      }
    } catch {
      errorDetail = `${fallbackError} (HTTP ${res.status})`;
    }
    throw new Error(errorDetail);
  }

  if (res.status === 204) {
    return {} as T;
  }

  try {
    return (await res.json()) as T;
  } catch {
    return {} as T;
  }
}
