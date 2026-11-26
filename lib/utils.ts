import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/** Merge class names, letting later Tailwind utilities win over earlier ones. */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Shared easing (the reference's framer ease, expo-out-like). */
export const EASE_OUT_EXPO = [0.16, 1, 0.3, 1] as const;
