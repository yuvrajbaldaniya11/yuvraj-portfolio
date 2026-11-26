// Lazily loaded motion feature bundles for <LazyMotion> (see MotionProvider).
// domAnimation: animate/exit/hover/tap/inView. domMax adds layout/drag.
import { domAnimation, domMax } from "motion/react";

export const animationFeatures = domAnimation;
export const layoutFeatures = domMax;
