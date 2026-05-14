export const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:4000";

export type ApiErrorPayload = {
  code?: string;
  message?: string;
  details?: unknown;
};

export class ApiError extends Error {
  code: string;
  details?: unknown;
  status: number;

  constructor(error: ApiErrorPayload, status: number) {
    super(error.message ?? "Something went wrong. Please try again.");
    this.name = "ApiError";
    this.code = error.code ?? "UNKNOWN_ERROR";
    this.details = error.details;
    this.status = status;
  }
}

type ApiRequestOptions = Omit<RequestInit, "body"> & {
  body?: unknown;
};

export async function apiRequest<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
  const { body, headers, ...requestOptions } = options;
  const requestHeaders = new Headers(headers);
  const hasBody = body !== undefined;

  if (hasBody && !requestHeaders.has("Content-Type")) {
    requestHeaders.set("Content-Type", "application/json");
  }

  const response = await fetch(`${API_URL}/api${path}`, {
    ...requestOptions,
    credentials: "include",
    headers: requestHeaders,
    body: hasBody ? JSON.stringify(body) : undefined
  });

  const payload = (await response.json().catch(() => ({}))) as {
    data?: T;
    error?: ApiErrorPayload;
  };

  if (!response.ok) {
    throw new ApiError(payload.error ?? {}, response.status);
  }

  return payload.data as T;
}
