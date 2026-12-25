"use client";

import { useEffect, useRef, useState } from "react";
import { useInView, useReducedMotion } from "motion/react";

type CountUpProps = {
  value: string;
  className?: string;
};

function parseParts(value: string) {
  // Split into numeric and non-numeric parts so "6 / 68" animates both numbers.
  const parts = value.split(/(\d+)/);
  return parts.map((part) => {
    if (/^\d+$/.test(part))
      return { type: "number" as const, value: parseInt(part, 10) };
    return { type: "text" as const, value: part };
  });
}

export function CountUp({ value, className }: CountUpProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.5 });
  const reduce = useReducedMotion() ?? false;
  const parts = parseParts(value);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (!inView || reduce) return;
    let raf = 0;
    const duration = 1200;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min((now - start) / duration, 1);
      // ease out cubic
      const eased = 1 - Math.pow(1 - t, 3);
      setProgress(eased);
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, reduce]);

  const display = parts
    .map((p) => {
      if (p.type === "text") return p.value;
      if (reduce || !inView) return String(p.value);
      return String(Math.round(p.value * progress));
    })
    .join("");

  // Before in view (and not reduced) show 0s to avoid flash of final value.
  const initial = parts
    .map((p) => (p.type === "text" ? p.value : "0"))
    .join("");

  return (
    <span ref={ref} className={className}>
      {reduce ? value : inView ? display : initial}
    </span>
  );
}
