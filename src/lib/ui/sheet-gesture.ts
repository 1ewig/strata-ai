/** Fraction of the sheet height the user must drag down to dismiss it. */
export const SHEET_DISMISS_DISTANCE_RATIO = 0.35;

/** Downward flick speed (px/s) that dismisses the sheet regardless of distance. */
export const SHEET_DISMISS_VELOCITY = 500;

export interface SheetDragEndInput {
  /** Vertical distance dragged from the resting position (positive = down). */
  offsetY: number;
  /** Vertical release velocity in px/s (positive = down). */
  velocityY: number;
  /** Rendered height of the sheet panel in px. */
  sheetHeight: number;
}

/**
 * Decides whether a finished drag should dismiss the bottom sheet.
 * Dismisses on a fast downward flick or when dragged past a share of its height.
 */
export function shouldDismissSheet({
  offsetY,
  velocityY,
  sheetHeight,
}: SheetDragEndInput): boolean {
  if (offsetY <= 0) return false;
  if (velocityY >= SHEET_DISMISS_VELOCITY) return true;
  if (sheetHeight <= 0) return false;
  return offsetY >= sheetHeight * SHEET_DISMISS_DISTANCE_RATIO;
}
