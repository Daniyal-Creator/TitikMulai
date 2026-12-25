"use client";

import { useEffect, useState } from "react";
import {
  motion,
  useMotionValue,
  useSpring,
  useReducedMotion,
} from "motion/react";

export function CustomCursor() {
  const reduce = useReducedMotion() ?? false;
  const [enabled, setEnabled] = useState(false);
  const [hovering, setHovering] = useState(false);
  const [visible, setVisible] = useState(false);

  const mx = useMotionValue(-100);
  const my = useMotionValue(-100);
  const sx = useSpring(mx, { stiffness: 260, damping: 28, mass: 0.4 });
  const sy = useSpring(my, { stiffness: 260, damping: 28, mass: 0.4 });

  useEffect(() => {
    if (reduce) return;
    const finePointer = window.matchMedia("(pointer: fine)");
    const update = () => setEnabled(finePointer.matches);
    update();
    finePointer.addEventListener("change", update);
    return () => finePointer.removeEventListener("change", update);
  }, [reduce]);

  useEffect(() => {
    if (!enabled) return;

    const onMove = (e: MouseEvent) => {
      mx.set(e.clientX);
      my.set(e.clientY);
      if (!visible) setVisible(true);
    };
    const onOver = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      const interactive = target.closest(
        "a, button, [role='button'], input, select, textarea",
      );
      setHovering(Boolean(interactive));
    };
    const onLeave = () => setVisible(false);
    const onEnter = () => setVisible(true);

    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseover", onOver);
    document.documentElement.addEventListener("mouseleave", onLeave);
    document.documentElement.addEventListener("mouseenter", onEnter);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseover", onOver);
      document.documentElement.removeEventListener("mouseleave", onLeave);
      document.documentElement.removeEventListener("mouseenter", onEnter);
    };
  }, [enabled, mx, my, visible]);

  if (!enabled) return null;

  return (
    <>
      <motion.div
        className="pointer-events-none fixed left-0 top-0 z-[100] hidden md:block"
        style={{ x: sx, y: sy, translateX: "-50%", translateY: "-50%" }}
        aria-hidden="true"
      >
        <motion.div
          animate={{
            width: hovering ? 44 : 14,
            height: hovering ? 44 : 14,
            opacity: visible ? 1 : 0,
            backgroundColor: hovering
              ? "rgba(238,139,85,0.12)"
              : "rgba(1,1,1,0.85)",
            borderColor: hovering ? "rgba(238,139,85,0.7)" : "rgba(1,1,1,0)",
          }}
          transition={{ type: "spring", stiffness: 260, damping: 22 }}
          className="rounded-full border"
          style={{ width: 14, height: 14 }}
        />
      </motion.div>
      <motion.div
        className="pointer-events-none fixed left-0 top-0 z-[100] hidden md:block"
        style={{ x: mx, y: my, translateX: "-50%", translateY: "-50%" }}
        aria-hidden="true"
      >
        <motion.div
          animate={{
            opacity: visible ? (hovering ? 0 : 1) : 0,
            scale: hovering ? 0 : 1,
          }}
          transition={{ duration: 0.15 }}
          className="h-1.5 w-1.5 rounded-full bg-orange"
        />
      </motion.div>
    </>
  );
}
