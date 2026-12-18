export class ApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '/api/v1').replace(/\/$/, '');
const TOKEN_KEY = 'radar_fever_auth_token';

export const saveApiToken = (token: string | null) => {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // The signed-in session can still continue in memory if storage is unavailable.
  }
};

export const apiRequest = async <T>(path: string, init: RequestInit = {}): Promise<T> => {
  const headers = new Headers(init.headers);
  if (init.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
  try {
    const token = localStorage.getItem(TOKEN_KEY);
    if (token) headers.set('Authorization', `Bearer ${token}`);
  } catch {
    // Continue without an authorization header if storage is unavailable.
  }

  const response = await fetch(`${API_BASE_URL}${path}`, { ...init, headers });
  const text = await response.text();
  let payload: unknown = null;
  if (text) {
    try { payload = JSON.parse(text); } catch { throw new SyntaxError('La réponse de l’API RADAR FEVER est invalide.'); }
  }
  if (!response.ok) {
    const message = payload && typeof payload === 'object' && 'error' in payload
      ? String((payload as { error: unknown }).error)
      : `Erreur API (${response.status}).`;
    throw new ApiError(message, response.status);
  }
  return payload as T;
};

export const canUseLocalPreviewFallback = (error: unknown) =>
  import.meta.env.DEV && (
    error instanceof TypeError ||
    error instanceof SyntaxError ||
    (error instanceof ApiError && error.status >= 500)
  );
