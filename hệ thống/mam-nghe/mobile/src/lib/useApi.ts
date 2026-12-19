import { useCallback, useEffect, useRef, useState } from 'react';
import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { api, errorText } from './api';

type State<T> = { data?: T; error?: string; loading: boolean; refreshing: boolean };

/**
 * Tải `{ data }` từ API; `path = null` để chưa tải.
 * - Tự tải lại (im lặng) mỗi khi quay lại màn hình, để dữ liệu luôn mới sau khi sửa ở màn khác.
 * - `refresh()` dùng cho thao tác kéo xuống để làm mới.
 */
export function useApi<T>(path: string | null) {
  const [state, setState] = useState<State<T>>({ loading: !!path, refreshing: false });
  const [tick, setTick] = useState(0);
  const pull = useRef(false);
  const skipFirstFocus = useRef(true);

  useEffect(() => {
    if (!path) { setState({ loading: false, refreshing: false }); return; }
    let alive = true;
    setState(s => ({ ...s, loading: s.data === undefined, refreshing: pull.current, error: undefined }));
    api<{ data: T }>(path)
      .then(r => alive && setState({ data: r.data, loading: false, refreshing: false }))
      .catch(e => alive && setState(s => ({ ...s, loading: false, refreshing: false, error: errorText(e) })))
      .finally(() => { pull.current = false; });
    return () => { alive = false; };
  }, [path, tick]);

  useFocusEffect(useCallback(() => {
    if (skipFirstFocus.current) { skipFirstFocus.current = false; return; }
    setTick(t => t + 1);
  }, []));

  const reload = useCallback(() => setTick(t => t + 1), []);
  const refresh = useCallback(() => { pull.current = true; setTick(t => t + 1); }, []);
  const setData = useCallback((data: T) => setState(s => ({ ...s, data })), []);
  return { ...state, reload, refresh, setData };
}

/** Lấy tham số query dạng chuỗi (expo-router có thể trả mảng). */
export function useParam(name: string): string | undefined {
  const params = useLocalSearchParams();
  const v = params[name];
  const s = Array.isArray(v) ? v[0] : v;
  return s ? String(s) : undefined;
}
