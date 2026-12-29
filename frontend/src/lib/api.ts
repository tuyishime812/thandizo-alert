const BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api";

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("ta_token");
}

export function setToken(token: string | null) {
  if (typeof window === "undefined") return;
  if (token) localStorage.setItem("ta_token", token);
  else localStorage.removeItem("ta_token");
}

function formatApiError(data: any, status: number): string {
  const detail = data && typeof data === "object" ? (data.detail ?? data.message) : null;

  // FastAPI/Pydantic validation errors: { detail: [{loc, msg, type}, ...] }
  if (Array.isArray(detail)) {
    const parts = detail
      .map((d) => {
        if (typeof d === "string") return d;
        if (d && typeof d === "object") {
          const loc = Array.isArray(d.loc) ? d.loc.filter((x: any) => x !== "body" && x !== "query" && x !== "path").join(".") : "";
          const msg = typeof d.msg === "string" ? d.msg : "";
          if (loc && msg) return `${loc}: ${msg}`;
          return msg || "";
        }
        return "";
      })
      .filter(Boolean);
    if (parts.length) return parts.join(". ");
  }

  if (typeof detail === "string" && detail.trim()) return detail;
  if (typeof data === "string" && data.trim()) return data;
  return `Request failed (${status})`;
}

export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) headers["Authorization"] = `Bearer ${token}`;

  let res: Response;
  try {
    res = await fetch(`${BASE}${path}`, { ...options, headers });
  } catch {
    throw new ApiError(0, "Cannot connect to the server. Please make sure the Thandizo backend is running and try again.");
  }
  if (res.status === 204) return undefined as T;

  const text = await res.text();
  let data: any = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }

  if (!res.ok) {
    const msg = formatApiError(data, res.status);
    // Only clear session on 401 for authenticated requests (not the login attempt itself).
    const isAuthLogin = path === "/auth/login";
    if (res.status === 401 && !isAuthLogin && typeof window !== "undefined") {
      localStorage.removeItem("ta_token");
      localStorage.removeItem("ta_user");
      if (window.location.pathname !== "/") {
        window.location.href = "/";
      }
    }
    throw new ApiError(res.status, msg);
  }
  return data as T;
}

export const get = <T>(path: string) => api<T>(path);
export const post = <T>(path: string, body?: unknown) =>
  api<T>(path, { method: "POST", body: body === undefined ? undefined : JSON.stringify(body) });
export const patch = <T>(path: string, body?: unknown) =>
  api<T>(path, { method: "PATCH", body: body === undefined ? undefined : JSON.stringify(body) });
export const put = <T>(path: string, body?: unknown) =>
  api<T>(path, { method: "PUT", body: body === undefined ? undefined : JSON.stringify(body) });
export const del = <T>(path: string) => api<T>(path, { method: "DELETE" });
