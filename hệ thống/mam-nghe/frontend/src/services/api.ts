// Khi không đặt VITE_API_URL, gọi API theo đúng host đang mở trang
// (localhost khi ở máy chủ, IP LAN khi mở từ điện thoại cùng WiFi).
const base = import.meta.env.VITE_API_URL ?? `http://${location.hostname}:4000/api/v1`;
const TOKEN_KEY = 'mn_token';

export class ApiError extends Error {
  constructor(message: string, public status: number) { super(message); }
}

export const session = {
  get token() { return localStorage.getItem(TOKEN_KEY); },
  set(token: string) { localStorage.setItem(TOKEN_KEY, token); },
  clear() { localStorage.removeItem(TOKEN_KEY); },
};

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const token = session.token;
  let response: Response;
  try {
    response = await fetch(base + path, { ...init, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...init?.headers } });
  } catch {
    throw new ApiError('Không kết nối được máy chủ. Hãy kiểm tra backend đã chạy.', 0);
  }
  const body = await response.json().catch(() => ({}));
  if (response.status === 401 && token) {
    session.clear();
    window.dispatchEvent(new Event('mn-logout'));
  }
  if (!response.ok) throw new ApiError(body.message ?? 'Kết nối máy chủ không thành công.', response.status);
  return body as T;
}

export const send = (method: 'POST' | 'PUT' | 'PATCH' | 'DELETE', body?: unknown): RequestInit => ({ method, body: body === undefined ? undefined : JSON.stringify(body) });
export const errorText = (e: unknown) => (e instanceof Error ? e.message : 'Có lỗi xảy ra. Vui lòng thử lại.');
