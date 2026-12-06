import { useCallback, useEffect, useRef } from 'react';

export default function useAutoSave({ value, isDirty, save, delay = 700 }) {
  const latestRef = useRef({ value, isDirty, save });
  const timerRef = useRef(null);
  const unmountTimerRef = useRef(null);
  const runningRef = useRef(null);
  const queuedRef = useRef(false);
  const lastSavedRef = useRef(null);

  latestRef.current = { value, isDirty, save };

  const flush = useCallback(async () => {
    window.clearTimeout(timerRef.current);
    timerRef.current = null;

    const current = latestRef.current;
    const signature = JSON.stringify(current.value);
    if (!current.isDirty || signature === lastSavedRef.current) return;

    if (runningRef.current) {
      queuedRef.current = true;
      await runningRef.current;
      return flush();
    }

    const operation = (async () => {
      try {
        await current.save(current.value);
        lastSavedRef.current = signature;
      } catch {
        // The mutation reports the error to the user.
      }
    })();
    runningRef.current = operation;

    await operation;
    runningRef.current = null;

    if (queuedRef.current) {
      queuedRef.current = false;
      return flush();
    }
  }, []);

  useEffect(() => {
    if (!isDirty) return undefined;
    timerRef.current = window.setTimeout(() => {
      void flush();
    }, delay);
    return () => {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    };
  }, [delay, flush, isDirty, value]);

  useEffect(() => {
    window.clearTimeout(unmountTimerRef.current);
    const handlePageHide = () => { void flush(); };
    window.addEventListener('pagehide', handlePageHide);
    return () => {
      window.removeEventListener('pagehide', handlePageHide);
      unmountTimerRef.current = window.setTimeout(() => {
        void flush();
      }, 0);
    };
  }, [flush]);

  return flush;
}
