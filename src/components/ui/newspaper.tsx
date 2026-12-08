"use client";

import type { Variants } from "framer-motion";
import { motion, useAnimation } from "framer-motion";
import type { HTMLAttributes } from "react";
import { forwardRef, useImperativeHandle } from "react";

import { cn } from "@/lib/utils";

export interface NewspaperIconHandle {
  startAnimation: () => void;
  stopAnimation: () => void;
}

interface NewspaperIconProps extends HTMLAttributes<HTMLDivElement> {
  size?: number;
}

const PATH_VARIANT: Variants = {
  normal: { pathLength: 1, opacity: 1, pathOffset: 0 },
  animate: {
    pathLength: [0, 1],
    opacity: [0, 1],
    pathOffset: [1, 0],
  },
};

const NewspaperIcon = forwardRef<NewspaperIconHandle, NewspaperIconProps>(
  ({ className, size = 28, ...props }, ref) => {
    const controls = useAnimation();

    useImperativeHandle(ref, () => ({
      startAnimation: () => controls.start("animate"),
      stopAnimation: () => controls.start("normal"),
    }));

    return (
      <div aria-hidden="true" className={cn(className)} {...props}>
        <svg
          fill="none"
          height={size}
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="2"
          viewBox="0 0 24 24"
          width={size}
          aria-hidden="true"
          xmlns="http://www.w3.org/2000/svg"
        >
          <motion.path animate={controls} d="M15 18h-5" variants={PATH_VARIANT} />
          <motion.path animate={controls} d="M18 14h-8" variants={PATH_VARIANT} />
          <motion.path
            animate={controls}
            d="M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-4 0v-9a2 2 0 0 1 2-2h2"
            variants={PATH_VARIANT}
          />
          <motion.path animate={controls} d="M10 6h8v4h-8V6Z" variants={PATH_VARIANT} />
        </svg>
      </div>
    );
  }
);

NewspaperIcon.displayName = "NewspaperIcon";

export { NewspaperIcon };
