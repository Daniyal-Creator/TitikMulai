"use client";

import Image, { type StaticImageData } from "next/image";
import { useRef } from "react";
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "motion/react";

type Props = {
  src: string | StaticImageData;
  alt: string;
  className?: string;
  containerClassName: string;
  overlayClassName?: string;
  sizes?: string;
};

export function ParallaxImage({
  src,
  alt,
  className,
  containerClassName,
  overlayClassName,
  sizes = "100vw",
}: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion() ?? false;
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });
  const y = useTransform(scrollYProgress, [0, 1], ["-8%", "8%"]);

  return (
    <div ref={ref} className={containerClassName}>
      <motion.div
        className="absolute inset-0"
        style={reduce ? undefined : { y, scale: 1.14 }}
      >
        <Image
          src={src}
          alt={alt}
          fill
          className={className ?? "object-cover"}
          sizes={sizes}
        />
      </motion.div>
      {overlayClassName ? <div className={overlayClassName} /> : null}
    </div>
  );
}
