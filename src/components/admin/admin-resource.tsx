'use client';
import { useEffect, useState } from 'react';
import { useAdminCall, errorText } from './admin-api';

export function useAdminResource<T>(path: string, version = 0): { data?: T; error?: string } {
  const adminCall = useAdminCall();
  const key = path + '|' + version;
  const [state, setState] = useState<{ key: string; data?: T; error?: string }>();
  useEffect(() => {
    const controller = new AbortController();
    adminCall<T>(path, undefined, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setState({ key, data });
      })
      .catch((cause) => {
        if (!controller.signal.aborted) setState({ key, error: errorText(cause) });
      });
    return () => controller.abort();
  }, [adminCall, key, path]);
  return state?.key === key ? state : {};
}

export function ResourceStatus({ error }: { error?: string }) {
  return error ? (
    <p className="notice" role="alert">
      {error}
    </p>
  ) : (
    <p role="status">Бор мешавад…</p>
  );
}
