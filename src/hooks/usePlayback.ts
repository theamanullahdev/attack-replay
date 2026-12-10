"use client";

import { useEffect, useState } from "react";

/** Capture-time clock driven by requestAnimationFrame. */
export function usePlayback(duration: number) {
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(2);

  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      setTime((t) => Math.min(duration, t + dt * speed));
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [playing, speed, duration]);

  useEffect(() => {
    if (playing && time >= duration) setPlaying(false);
  }, [playing, time, duration]);

  const toggle = () => {
    if (!playing && time >= duration) setTime(0);
    setPlaying(!playing);
  };

  return { time, setTime, playing, toggle, speed, setSpeed };
}

export type Playback = ReturnType<typeof usePlayback>;
