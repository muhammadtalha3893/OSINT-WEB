import { useEffect, useRef, useState } from 'react';

interface Props {
  /** Real API value. null renders an honest em-dash, never a fake number. */
  value: number | null;
  suffix?: string;
  decimals?: number;
  duration?: number;
  stat?: string;
  className?: string;
}

/**
 * Fix #2 — counters start at 0, ease out, clamp every frame (no overshoot:
 * uptime can never render above 100%, adapter count can never exceed its API
 * target), then lock on the exact API value and never restart for that value.
 * Values are floored at 0 so a stray leading '-' can never appear.
 */
export default function StatCounter({ value, suffix = '', decimals = 0, duration = 1500, stat, className = '' }: Props) {
  const target = value == null ? null : Math.max(0, suffix === '%' ? Math.min(100, value) : value);
  const [display, setDisplay] = useState(0);
  const [lockedAt, setLockedAt] = useState<number | null>(null);
  const currentRef = useRef(0);
  const lockedRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (target == null) {
      lockedRef.current = null;
      currentRef.current = 0;
      setDisplay(0);
      setLockedAt(null);
      return;
    }
    // Already locked on this exact API value — never restart the animation.
    if (lockedRef.current === target) return;

    const from = Math.min(currentRef.current, target);
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3); // ease-out cubic
      let v = from + (target - from) * eased;
      v = Math.max(0, Math.min(target, v)); // clamp EVERY frame — no overshoot, no negatives
      currentRef.current = v;
      if (t >= 1) {
        currentRef.current = target;
        lockedRef.current = target; // lock on the exact API value
        setDisplay(target);
        setLockedAt(target); // state change guarantees a re-render even when the value is 0
        rafRef.current = null;
        return;
      }
      setDisplay(v);
      rafRef.current = requestAnimationFrame(step);
    };
    if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(step);
    return () => {
      if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
    };
  }, [target, duration]);

  const locked = target != null && lockedAt === target && lockedRef.current === target;
  const shown = target == null ? null : locked ? target : display;
  const text = shown == null ? '—' : shown.toFixed(decimals).replace(/^-/, '') + suffix;

  return (
    <span data-stat={stat} data-target={target ?? ''} data-locked={locked ? 'true' : 'false'} className={`tabular-nums ${className}`}>
      {text}
    </span>
  );
}
