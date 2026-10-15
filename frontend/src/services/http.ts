/** Base de la API. Usa VITE_API_BASE_URL o el proxy local /api/v1. */
export const API_BASE = ((import.meta as any).env?.VITE_API_BASE_URL as string) || '/api/v1';

/** Arma los encabezados con el token guardado, si hay sesión. Devuelve ese objeto de encabezados. */
export function getHeaders(): HeadersInit {
  const token = localStorage.getItem('bh_token');
  const headers: HeadersInit = {};
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
}

/** Lanza Error con el detail del servidor, o el texto de respaldo, cuando la respuesta no es correcta. */
export async function throwIfNotOk(res: Response, fallback: string): Promise<void> {
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: fallback }));
    const detail = err && typeof err.detail === 'string' ? err.detail : fallback;
    throw new Error(detail || fallback);
  }
}

/** Lee el JSON si la respuesta es correcta. Si no, lanza Error con el detail del servidor o el texto de respaldo. */
export async function readJson<T>(res: Response, fallback: string): Promise<T> {
  await throwIfNotOk(res, fallback);
  return res.json();
}
