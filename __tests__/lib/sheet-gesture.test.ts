import { describe, expect, it } from 'bun:test';
import {
  SHEET_DISMISS_DISTANCE_RATIO,
  SHEET_DISMISS_VELOCITY,
  shouldDismissSheet,
} from '@/lib/ui/sheet-gesture';

const HEIGHT = 400;

describe('shouldDismissSheet', () => {
  it('keeps the sheet open for a small, slow drag', () => {
    expect(shouldDismissSheet({ offsetY: 40, velocityY: 50, sheetHeight: HEIGHT })).toBe(false);
  });

  it('dismisses once dragged past the distance ratio', () => {
    const offsetY = HEIGHT * SHEET_DISMISS_DISTANCE_RATIO;
    expect(shouldDismissSheet({ offsetY, velocityY: 0, sheetHeight: HEIGHT })).toBe(true);
  });

  it('stays open just short of the distance ratio', () => {
    const offsetY = HEIGHT * SHEET_DISMISS_DISTANCE_RATIO - 1;
    expect(shouldDismissSheet({ offsetY, velocityY: 0, sheetHeight: HEIGHT })).toBe(false);
  });

  it('dismisses on a fast downward flick even over a short distance', () => {
    expect(
      shouldDismissSheet({ offsetY: 20, velocityY: SHEET_DISMISS_VELOCITY, sheetHeight: HEIGHT }),
    ).toBe(true);
  });

  it('ignores an upward flick', () => {
    expect(
      shouldDismissSheet({ offsetY: 20, velocityY: -SHEET_DISMISS_VELOCITY * 2, sheetHeight: HEIGHT }),
    ).toBe(false);
  });

  it('never dismisses when the sheet is at or above its resting position', () => {
    expect(shouldDismissSheet({ offsetY: 0, velocityY: 2000, sheetHeight: HEIGHT })).toBe(false);
    expect(shouldDismissSheet({ offsetY: -10, velocityY: 2000, sheetHeight: HEIGHT })).toBe(false);
  });

  it('falls back to velocity only when the height is unknown', () => {
    expect(shouldDismissSheet({ offsetY: 500, velocityY: 0, sheetHeight: 0 })).toBe(false);
    expect(shouldDismissSheet({ offsetY: 5, velocityY: 900, sheetHeight: 0 })).toBe(true);
  });
});
