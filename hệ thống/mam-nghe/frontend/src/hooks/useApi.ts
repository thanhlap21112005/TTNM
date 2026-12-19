import { useCallback, useEffect, useState } from 'react';
import { api, errorText } from '../services/api';

/** Tải dữ liệu `{ data }` từ API; path = null để chưa tải. */
export function useApi<T>(path: string | null) {
  const [state, setState] = useState<{ data?: T; error?: string; loading: boolean }>({ loading: !!path });
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (!path) { setState({ loading: false }); return; }
    let alive = true;
    setState(s => ({ ...s, loading: true, error: undefined }));
    api<{ data: T }>(path)
      .then(r => alive && setState({ data: r.data, loading: false }))
      .catch(e => alive && setState({ loading: false, error: errorText(e) }));
    return () => { alive = false; };
  }, [path, tick]);
  const reload = useCallback(() => setTick(t => t + 1), []);
  const setData = useCallback((data: T) => setState(s => ({ ...s, data })), []);
  return { ...state, reload, setData };
}
