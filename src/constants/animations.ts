import type { Variants, Transition } from 'motion/react';

/**
 * Architectural cubic bezier deceleration curve ([0.16, 1, 0.3, 1]).
 * Starts swiftly and settles smoothly into resting position without bounce or jitter.
 */
export const EASING_ARCHITECTURAL = [0.16, 1, 0.3, 1] as const;

export const WORK_GROUP_STAGGER_STEP_S = 0.045;
export const WORK_GROUP_STAGGER_CAP_S = 0.27;

/**
 * Subtle capped stagger delay (in seconds) for items revealed together inside a WorkGroupCard.
 * Capped so multi-tool turns still finish settling quickly.
 */
export function getWorkGroupStaggerDelay(index: number): number {
  if (index <= 0) return 0;
  return Math.min(index * WORK_GROUP_STAGGER_STEP_S, WORK_GROUP_STAGGER_CAP_S);
}

/**
 * Tool card entrance transition (opacity + deblur bloom).
 * Accepts an optional `custom` delay in seconds for staggered work groups.
 */
export const toolEntranceVariants: Variants = {
  hidden: { opacity: 0, filter: 'blur(4px)' },
  visible: (delay = 0) => ({
    opacity: 1,
    filter: 'blur(0px)',
    transition: {
      duration: 0.65,
      delay: typeof delay === 'number' ? delay : 0,
      ease: EASING_ARCHITECTURAL,
    },
  }),
};

/**
 * Standard soft spring transition for responsive, calm micro-interactions.
 */
export const softSpring: Transition = {
  type: 'spring',
  damping: 28,
  stiffness: 300,
};

export const gentleSpring: Transition = {
  type: 'spring',
  damping: 32,
  stiffness: 220,
};

/**
 * Jitter-free height collapse & expand animation with pure ease curves and strict overflow containment.
 */
export const accordionVariants: Variants = {
  hidden: {
    height: 0,
    opacity: 0,
    transition: {
      height: { duration: 0.18, ease: [0.4, 0, 0.2, 1] },
      opacity: { duration: 0.12 },
    },
  },
  visible: {
    height: 'auto',
    opacity: 1,
    transition: {
      height: { duration: 0.2, ease: [0, 0, 0.2, 1] },
      opacity: { duration: 0.16, delay: 0.02 },
    },
  },
};

/**
 * Popover and dropdown menu floating animation.
 */
export const popoverVariants: Variants = {
  hidden: {
    opacity: 0,
    y: 8,
    scale: 0.96,
    transition: { duration: 0.12, ease: 'easeIn' },
  },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      type: 'spring',
      damping: 26,
      stiffness: 360,
    },
  },
  exit: {
    opacity: 0,
    y: 6,
    scale: 0.96,
    transition: { duration: 0.1, ease: 'easeIn' },
  },
};

/**
 * Bottom sheet scrim fade.
 */
export const sheetBackdropVariants: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { duration: 0.2, ease: 'easeOut' } },
  exit: { opacity: 0, transition: { duration: 0.18, ease: 'easeIn' } },
};

/**
 * Bottom sheet panel: spring up from the bottom edge, ease out on dismissal.
 */
export const sheetPanelVariants: Variants = {
  hidden: { y: '100%' },
  visible: {
    y: 0,
    transition: { type: 'spring', damping: 34, stiffness: 380 },
  },
  exit: {
    y: '100%',
    transition: { duration: 0.22, ease: [0.4, 0, 1, 1] },
  },
};

/**
 * Drag-to-dismiss behavior for the bottom sheet panel. Dragging is vertical only,
 * rigid upward (no overscroll past the resting position), free downward, and the
 * panel springs back to rest when released short of the dismissal threshold.
 * The drag is started manually from the grab handle (`dragListener: false`) so
 * scrolling the sheet content never competes with the gesture.
 */
export const sheetDragProps = {
  drag: 'y',
  dragListener: false,
  dragConstraints: { top: 0 },
  dragElastic: { top: 0, bottom: 1 },
  dragSnapToOrigin: true,
} as const;

/**
 * Floating button pill animation (e.g. Scroll to Bottom).
 */
export const pillFloatVariants: Variants = {
  hidden: {
    opacity: 0,
    y: 12,
    scale: 0.92,
    transition: { duration: 0.14, ease: 'easeIn' },
  },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      type: 'spring',
      damping: 24,
      stiffness: 340,
    },
  },
  exit: {
    opacity: 0,
    y: 8,
    scale: 0.94,
    transition: { duration: 0.12, ease: 'easeIn' },
  },
};

/**
 * Thumbnail pop-in / scale-down removal animation for chat input attachments.
 */
export const attachmentThumbVariants: Variants = {
  hidden: {
    opacity: 0,
    scale: 0.75,
    y: 4,
  },
  visible: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: {
      type: 'spring',
      damping: 24,
      stiffness: 380,
    },
  },
  exit: {
    opacity: 0,
    scale: 0.75,
    y: 4,
    transition: { duration: 0.12, ease: 'easeIn' },
  },
};

/**
 * Empty state hero stagger orchestration: calm architectural slide + soft deblur.
 */
export const heroStaggerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.065,
      delayChildren: 0.02,
    },
  },
};

export const heroItemVariants: Variants = {
  hidden: { opacity: 0, y: 10, filter: 'blur(4px)' },
  visible: {
    opacity: 1,
    y: 0,
    filter: 'blur(0px)',
    transition: {
      duration: 0.5,
      ease: EASING_ARCHITECTURAL,
    },
  },
};

/** Keeps the interactive composer sharp (no blur filter) while sliding into place. */
export const heroInputVariants: Variants = {
  hidden: { opacity: 0, y: 10 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.48,
      ease: EASING_ARCHITECTURAL,
    },
  },
};

/** Orchestrates a gentle left-to-right ripple across the suggestion chips. */
export const heroChipsVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.035,
    },
  },
};

export const heroChipVariants: Variants = {
  hidden: { opacity: 0, y: 6, filter: 'blur(3px)' },
  visible: {
    opacity: 1,
    y: 0,
    filter: 'blur(0px)',
    transition: {
      duration: 0.42,
      ease: EASING_ARCHITECTURAL,
    },
  },
};

export const emblemPopVariants: Variants = {
  hidden: { opacity: 0, y: 8, scale: 0.94, filter: 'blur(6px)' },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    filter: 'blur(0px)',
    transition: {
      duration: 0.55,
      ease: EASING_ARCHITECTURAL,
    },
  },
};

/**
 * Calm slide + soft deblur for file activity cards revealed when a live turn ends.
 */
export const fileActivityRevealVariants: Variants = {
  hidden: { opacity: 0, y: 6, filter: 'blur(3px)' },
  visible: {
    opacity: 1,
    y: 0,
    filter: 'blur(0px)',
    transition: {
      duration: 0.4,
      ease: EASING_ARCHITECTURAL,
    },
  },
};

/**
 * Interactive button tap/hover presets.
 */
export const chipHoverProps = {
  whileHover: { scale: 1.02, y: -1 },
  whileTap: { scale: 0.97 },
  transition: { duration: 0.15 } as Transition,
};

export const buttonTapProps = {
  whileHover: { scale: 1.04 },
  whileTap: { scale: 0.95 },
  transition: { duration: 0.12 } as Transition,
};
