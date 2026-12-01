/** Hysteresis ratio for collapsing back to single-row mode (prevents width-change oscillation). */
export const COLLAPSE_HYSTERESIS_RATIO = 0.85;

/** Minimum character fallback when DOM width measurements are unavailable. */
export const FALLBACK_COLLAPSE_MAX_CHARS = 32;

export interface InputExpansionStateInput {
  isCurrentlyExpanded: boolean;
  value: string;
  hasAttachments: boolean;
  hasAttachError: boolean;
  isBlocked: boolean;
  isCompacting: boolean;
  /**
   * True while the mobile composer should stay expanded after textarea focus
   * (cleared on pointerdown outside the composer, not on blur).
   */
  isComposerHeld?: boolean;
  /** True when the compact single-row textarea wraps onto a second line. */
  isCompactOverflowing: boolean;
  /** Measured single-line width of `value` in px, or null if unavailable. */
  measuredTextWidth: number | null;
  /** Inner width available to text in the compact single-row slot in px, or null if unavailable. */
  compactInnerWidth: number | null;
}

/**
 * Pure decision function determining whether the chat input should render in
 * two-row expanded mode or single-row compact mode.
 *
 * Uses a hysteresis ratio when already expanded so widening the textarea from
 * the compact center column to the full-width top row never triggers a
 * collapse/expand ping-pong loop.
 */
export function computeNextExpandedState({
  isCurrentlyExpanded,
  value,
  hasAttachments,
  hasAttachError,
  isBlocked,
  isCompacting,
  isComposerHeld = false,
  isCompactOverflowing,
  measuredTextWidth,
  compactInnerWidth,
}: InputExpansionStateInput): boolean {
  if (hasAttachments || hasAttachError || isBlocked || isCompacting) {
    return true;
  }

  if (value.includes('\n') || isComposerHeld) {
    return true;
  }

  if (value.length === 0) {
    return false;
  }

  const hasValidWidths =
    measuredTextWidth !== null &&
    compactInnerWidth !== null &&
    compactInnerWidth > 0;

  if (!isCurrentlyExpanded) {
    if (isCompactOverflowing) {
      return true;
    }
    if (hasValidWidths && measuredTextWidth >= compactInnerWidth) {
      return true;
    }
    return false;
  }

  // Already expanded: stay expanded until text shrinks comfortably inside the compact width.
  if (hasValidWidths) {
    return measuredTextWidth >= compactInnerWidth * COLLAPSE_HYSTERESIS_RATIO;
  }

  return value.length > FALLBACK_COLLAPSE_MAX_CHARS;
}
