"use client";

import { motion, useScroll, useSpring, useReducedMotion } from "motion/react";

export function ScrollProgress() {
  const reduce = useReducedMotion() ?? false;
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 30,
    mass: 0.2,
  });

  if (reduce) return null;

  return (
    <motion.div
      className="fixed left-0 right-0 top-0 z-[80] h-[3px] origin-left bg-orange"
      style={{ scaleX }}
      aria-hidden="true"
    />
  );
}
