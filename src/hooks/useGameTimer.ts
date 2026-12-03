import { useCallback, useEffect, useRef, useState } from 'react';

interface UseGameTimerOptions {
  durationSeconds: number;
  onTick?: (remainingMs: number, elapsedMs: number) => void;
  onExpire: () => void;
}

export function useGameTimer({ durationSeconds, onTick, onExpire }: UseGameTimerOptions) {
  const totalMs = durationSeconds * 1000;
  const [remainingMs, setRemainingMs] = useState<number>(totalMs);
  const [isRunning, setIsRunning] = useState(false);

  const endTimestampRef = useRef<number>(0);
  const rafIdRef = useRef<number | null>(null);
  const intervalIdRef = useRef<number | null>(null);
  const expiredRef = useRef<boolean>(false);
  const remainingRef = useRef<number>(totalMs);

  const onExpireRef = useRef(onExpire);
  const onTickRef = useRef(onTick);

  useEffect(() => {
    onExpireRef.current = onExpire;
    onTickRef.current = onTick;
  }, [onExpire, onTick]);

  const clearTimers = useCallback(() => {
    if (rafIdRef.current !== null) {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }
    if (intervalIdRef.current !== null) {
      window.clearInterval(intervalIdRef.current);
      intervalIdRef.current = null;
    }
  }, []);

  const stop = useCallback(() => {
    clearTimers();
    setIsRunning(false);
  }, [clearTimers]);

  const reset = useCallback(() => {
    clearTimers();
    expiredRef.current = false;
    remainingRef.current = totalMs;
    setRemainingMs(totalMs);
    setIsRunning(false);
  }, [clearTimers, totalMs]);

  const start = useCallback(() => {
    clearTimers();
    expiredRef.current = false;
    const now = performance.now();
    endTimestampRef.current = now + totalMs;
    remainingRef.current = totalMs;
    setRemainingMs(totalMs);
    setIsRunning(true);

    const step = () => {
      if (expiredRef.current) return;
      const nowTime = performance.now();
      const nextRemaining = Math.max(0, endTimestampRef.current - nowTime);
      remainingRef.current = nextRemaining;
      setRemainingMs(nextRemaining);
      onTickRef.current?.(nextRemaining, totalMs - nextRemaining);

      if (nextRemaining <= 0) {
        expiredRef.current = true;
        clearTimers();
        setIsRunning(false);
        onExpireRef.current();
        return;
      }

      rafIdRef.current = requestAnimationFrame(step);
    };

    rafIdRef.current = requestAnimationFrame(step);

    // Backup interval in case tab is backgrounded and rAF is throttled
    intervalIdRef.current = window.setInterval(() => {
      if (expiredRef.current) return;
      const nextRemaining = Math.max(0, endTimestampRef.current - performance.now());
      if (nextRemaining <= 0) {
        remainingRef.current = 0;
        setRemainingMs(0);
        expiredRef.current = true;
        clearTimers();
        setIsRunning(false);
        onExpireRef.current();
      }
    }, 200);
  }, [clearTimers, totalMs]);

  useEffect(() => {
    return () => {
      clearTimers();
    };
  }, [clearTimers]);

  return {
    remainingMs,
    remainingSeconds: Math.ceil(remainingMs / 1000),
    elapsedSeconds: Math.max(0, (totalMs - remainingMs) / 1000),
    isRunning,
    remainingRef,
    start,
    stop,
    reset,
  };
}
