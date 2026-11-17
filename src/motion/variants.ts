// Motion personality: Corporate — clean, decisive, no overshoot on structural
// motion. Animate-ui-flavoured springs for interactive feedback only.
export const spring = {type: 'spring', stiffness: 420, damping: 34, mass: 0.9} as const;
export const softSpring = {type: 'spring', stiffness: 260, damping: 30} as const;

// MD3 Accelerate for exits (gentle start, fast departure) — directional easing.
export const exitEase = [0.3, 0, 1, 1] as const;
// MD3 Emphasized for entrances (decelerating landing).
export const enterEase = [0.05, 0.7, 0.1, 1] as const;

export const rowVariants = {
  initial: {opacity: 0, y: 8, scale: 0.98},
  animate: {opacity: 1, y: 0, scale: 1, transition: {duration: 0.2, ease: enterEase}},
  exit: {opacity: 0, x: -16, scale: 0.98, transition: {duration: 0.13, ease: exitEase}},
  completed: {opacity: 0.6, transition: {duration: 0.2, ease: enterEase}},
} as const;

export const listVariants = {
  initial: {},
  animate: {transition: {staggerChildren: 0.035}}, // 20 rows ≈ 700ms cap; cap below.
} as const;

export const fadeVariants = {
  initial: {opacity: 0, y: 4},
  animate: {opacity: 1, y: 0, transition: {duration: 0.2, ease: enterEase}},
  exit: {opacity: 0, transition: {duration: 0.14, ease: exitEase}},
} as const;

export const dialogVariants = {
  initial: {opacity: 0, scale: 0.96, y: 8},
  animate: {opacity: 1, scale: 1, y: 0, transition: softSpring},
  exit: {opacity: 0, scale: 0.98, transition: {duration: 0.12, ease: exitEase}},
} as const;
