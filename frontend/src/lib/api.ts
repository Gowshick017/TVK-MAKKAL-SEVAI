export interface HealthStatus {
  status: string;
  app_name: string;
  environment: string;
  database: string;
}

export interface ApiErrorPayload {
  error?: {
    code: string;
    message: string;
  };
}

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://127.0.0.1:8000/api/v1";

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const headers = new Headers(options.headers);
  if (!headers.has("Content-Type") && options.body) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
    cache: "no-store",
  });

  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const data = (await response.json()) as ApiErrorPayload;
      if (data.error?.message) {
        message = data.error.message;
      }
    } catch {
      // ignore non-JSON error body
    }
    throw new Error(message);
  }

  return (await response.json()) as T;
}

export function fetchHealthStatus(): Promise<HealthStatus> {
  return apiFetch<HealthStatus>("/health");
}
