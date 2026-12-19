import { useSyncExternalStore } from 'react';
import { Platform } from 'react-native';
import Constants from 'expo-constants';
import * as SecureStore from 'expo-secure-store';

const TOKEN_KEY = 'mn_token';
const SERVER_KEY = 'mn_server';

/**
 * Địa chỉ API mặc định:
 * 1. EXPO_PUBLIC_API_URL (nếu khai báo trong mobile/.env),
 * 2. cùng IP với máy đang chạy `expo start` (điện thoại thật / máy ảo trong cùng mạng Wi-Fi),
 * 3. localhost (iOS Simulator).
 */
function defaultBase() {
  const env = process.env.EXPO_PUBLIC_API_URL;
  if (env) return env.replace(/\/$/, '');
  // Trình duyệt: backend chạy cùng máy với trang web, cổng 4000.
  if (Platform.OS === 'web' && typeof window !== 'undefined') return `${window.location.protocol}//${window.location.hostname}:4000/api/v1`;
  const host = Constants.expoConfig?.hostUri?.split(':')[0];
  if (host) return `http://${host}:4000/api/v1`;
  return 'http://localhost:4000/api/v1';
}

let token: string | null = null;
let customBase: string | null = null;
let ready = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach(l => l());

/** Điện thoại: SecureStore (Keychain/Keystore). Trình duyệt: localStorage (SecureStore không hỗ trợ web). */
const isWeb = Platform.OS === 'web';
async function read(key: string): Promise<string | null> {
  try { return isWeb ? globalThis.localStorage?.getItem(key) ?? null : await SecureStore.getItemAsync(key); } catch { return null; }
}
async function store(key: string, value: string | null) {
  try {
    if (isWeb) { if (value === null) globalThis.localStorage?.removeItem(key); else globalThis.localStorage?.setItem(key, value); return; }
    if (value === null) await SecureStore.deleteItemAsync(key);
    else await SecureStore.setItemAsync(key, value);
  } catch { /* không lưu được: chỉ giữ trong bộ nhớ */ }
}

export const session = {
  get token() { return token; },
  get ready() { return ready; },
  /** Đọc token và địa chỉ máy chủ đã lưu khi mở ứng dụng. */
  async load() {
    token = await read(TOKEN_KEY);
    customBase = await read(SERVER_KEY);
    ready = true; emit();
  },
  set(t: string) { token = t; store(TOKEN_KEY, t); emit(); },
  clear() { token = null; store(TOKEN_KEY, null); emit(); },
  subscribe(fn: () => void) { listeners.add(fn); return () => { listeners.delete(fn); }; },
};

export const server = {
  get base() { return customBase ?? defaultBase(); },
  get isCustom() { return !!customBase; },
  /** Đổi địa chỉ máy chủ (null = dùng mặc định). */
  set(url: string | null) {
    const clean = url?.trim().replace(/\/$/, '') || null;
    customBase = clean; store(SERVER_KEY, clean); emit();
  },
};

/** Token hiện tại; component tự vẽ lại khi đăng nhập/đăng xuất. */
export function useSession() {
  return useSyncExternalStore(session.subscribe, () => (ready ? token ?? '' : null));
}

export class ApiError extends Error {
  constructor(message: string, public status: number) { super(message); }
}

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const t = token;
  let response: Response;
  try {
    response = await fetch(server.base + path, {
      ...init,
      headers: { 'Content-Type': 'application/json', Accept: 'application/json', ...(t ? { Authorization: `Bearer ${t}` } : {}), ...(init?.headers as Record<string, string> | undefined) },
    });
  } catch {
    throw new ApiError(`Không kết nối được máy chủ (${server.base}). Hãy kiểm tra backend đã chạy và điện thoại cùng mạng Wi-Fi.`, 0);
  }
  const body = await response.json().catch(() => ({}));
  if (response.status === 401 && t) session.clear();
  if (!response.ok) throw new ApiError(body.message ?? 'Kết nối máy chủ không thành công.', response.status);
  return body as T;
}

export const send = (method: 'POST' | 'PUT' | 'PATCH' | 'DELETE', body?: unknown): RequestInit => ({ method, body: body === undefined ? undefined : JSON.stringify(body) });
export const errorText = (e: unknown) => (e instanceof Error ? e.message : 'Có lỗi xảy ra. Vui lòng thử lại.');
