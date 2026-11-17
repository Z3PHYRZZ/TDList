// Named motion tokens for TDList. Springs are animate-ui-flavoured: quick,
// physical, no bounce that would fight a productivity UI.
export const spring = {type: 'spring', stiffness: 420, damping: 34, mass: 0.9} as const;
export const softSpring = {type: 'spring', stiffness: 260, damping: 30} as const;

export const rowVariants = {
  initial: {opacity: 0, y: 8, scale: 0.98},
  animate: {opacity: 1, y: 0, scale: 1, transition: spring},
  exit: {opacity: 0, x: -24, transition: {duration: 0.16, ease: 'easeOut'}},
} as const;

export const listVariants = {
  animate: {transition: {staggerChildren: 0.035}},
} as const;

export const dialogVariants = {
  initial: {opacity: 0, scale: 0.96, y: 8},
  animate: {opacity: 1, scale: 1, y: 0, transition: softSpring},
  exit: {opacity: 0, scale: 0.98, transition: {duration: 0.12}},
} as const;
