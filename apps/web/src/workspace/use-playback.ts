import { useEffect, useState } from "react";

const STEP_DURATION_MS = 700;
export const SPEEDS = [0.5, 1, 2] as const;

export function prefersReducedMotion() {
  return (
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false
  );
}

/** The cursor counts back from the newest frame, so it survives new history. */
export function usePlayback(frameCount: number, fromStart = false) {
  const [offset, setOffset] = useState(fromStart ? frameCount - 1 : 0);
  const [sought, setSought] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<number>(1);
  const last = frameCount - 1;
  const cursor = Math.max(0, last - offset);
  const duration = STEP_DURATION_MS / speed;

  useEffect(() => {
    if (!playing || cursor >= last) return;
    const timer = window.setTimeout(() => {
      setOffset(last - cursor - 1);
      if (cursor + 1 === last) setPlaying(false);
    }, duration);
    return () => window.clearTimeout(timer);
  }, [playing, cursor, last, duration]);

  return {
    cursor,
    last,
    playing,
    speed,
    duration,
    /** True after the learner moved the cursor, until the next command. */
    sought: sought && !playing,
    setSpeed,
    seek(index: number) {
      setPlaying(false);
      setSought(true);
      setOffset(last - index);
    },
    toggle() {
      if (last === 0) return;
      setSought(true);
      if (!playing && cursor === last) setOffset(last);
      setPlaying(!playing);
    },
    /** Shows the frames a command just added, one by one when motion is fine. */
    follow(added: number) {
      const animate = added > 1 && !prefersReducedMotion();
      setSought(false);
      setOffset(animate ? added - 1 : 0);
      setPlaying(animate);
    },
  };
}
