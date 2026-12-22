/**
 * Platform-agnostic API client. The token store is injected so the same
 * client runs on web (localStorage) and mobile (AsyncStorage):
 *
 *   const api = createApi({ baseUrl, getToken: () => AsyncStorage.getItem('hc_token') });
 */

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export interface ApiClientOptions {
  baseUrl: string;
  /** Returns the bearer token, or null when signed out. May be async. */
  getToken: () => string | null | Promise<string | null>;
}

export function createApi({ baseUrl, getToken }: ApiClientOptions) {
  const request = async <T>(path: string, options: RequestInit = {}): Promise<T> => {
    const token = await getToken();
    const res = await fetch(`${baseUrl}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...options.headers,
      },
    });
    if (!res.ok) {
      let message = `Request failed (${res.status})`;
      try {
        const body = await res.json();
        message = Array.isArray(body.message) ? body.message[0] : body.message || message;
      } catch { /* non-JSON error body */ }
      throw new ApiError(res.status, message);
    }
    if (res.status === 204) return undefined as T;
    return res.json();
  };

  return {
    get: <T>(path: string) => request<T>(path),
    post: <T>(path: string, body?: unknown) =>
      request<T>(path, { method: 'POST', body: body !== undefined ? JSON.stringify(body) : undefined }),
    patch: <T>(path: string, body?: unknown) =>
      request<T>(path, { method: 'PATCH', body: body !== undefined ? JSON.stringify(body) : undefined }),
    delete: <T>(path: string) => request<T>(path, { method: 'DELETE' }),
  };
}

export type ApiClient = ReturnType<typeof createApi>;
