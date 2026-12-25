"use client";

import { motion, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";

type Props = {
  children: ReactNode;
  className?: string;
  delay?: number;
};

export function ImageReveal({ children, className, delay = 0 }: Props) {
  const reduce = useReducedMotion() ?? false;
  if (reduce) return <div className={className}>{children}</div>;

  return (
    <motion.div
      className={className}
      initial={{
        clipPath: "inset(12% 12% 12% 12% round 20px)",
        scale: 1.02,
        opacity: 0.7,
      }}
      whileInView={{
        clipPath: "inset(0% 0% 0% 0% round 20px)",
        scale: 1,
        opacity: 1,
      }}
      viewport={{ once: true, amount: 0.25 }}
      transition={{ duration: 0.9, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}
