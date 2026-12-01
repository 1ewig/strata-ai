import { describe, expect, it } from 'bun:test';
import {
  COLLAPSE_HYSTERESIS_RATIO,
  computeNextExpandedState,
  FALLBACK_COLLAPSE_MAX_CHARS,
  type InputExpansionStateInput,
} from '@/lib/chat/input-layout';

function makeInput(overrides: Partial<InputExpansionStateInput> = {}): InputExpansionStateInput {
  return {
    isCurrentlyExpanded: false,
    value: 'Hello world',
    hasAttachments: false,
    hasAttachError: false,
    isBlocked: false,
    isCompacting: false,
    isCompactOverflowing: false,
    measuredTextWidth: 80,
    compactInnerWidth: 300,
    ...overrides,
  };
}

describe('computeNextExpandedState', () => {
  it('stays compact for short single-line text without attachments or notices', () => {
    expect(computeNextExpandedState(makeInput())).toBe(false);
  });

  it('expands when attachments, attach errors, blocked state, or compacting are active', () => {
    expect(computeNextExpandedState(makeInput({ value: '', hasAttachments: true }))).toBe(true);
    expect(computeNextExpandedState(makeInput({ value: '', hasAttachError: true }))).toBe(true);
    expect(computeNextExpandedState(makeInput({ value: '', isBlocked: true }))).toBe(true);
    expect(computeNextExpandedState(makeInput({ value: '', isCompacting: true }))).toBe(true);
  });

  it('expands when input contains an explicit newline', () => {
    expect(computeNextExpandedState(makeInput({ value: 'line 1\nline 2' }))).toBe(true);
  });

  it('expands from compact when compact textarea overflows or text width meets compact width', () => {
    expect(computeNextExpandedState(makeInput({ isCompactOverflowing: true }))).toBe(true);
    expect(
      computeNextExpandedState(makeInput({ measuredTextWidth: 300, compactInnerWidth: 300 })),
    ).toBe(true);
  });

  it('collapses back to compact immediately when cleared to empty string', () => {
    expect(
      computeNextExpandedState(
        makeInput({
          isCurrentlyExpanded: true,
          value: '',
          measuredTextWidth: 0,
          compactInnerWidth: 300,
        }),
      ),
    ).toBe(false);
  });

  it('stays expanded while the composer is held even if the value is empty', () => {
    expect(
      computeNextExpandedState(
        makeInput({
          isCurrentlyExpanded: true,
          value: '',
          isComposerHeld: true,
          measuredTextWidth: 0,
          compactInnerWidth: 300,
        }),
      ),
    ).toBe(true);
  });

  it('collapses an empty field when the composer is not held', () => {
    expect(
      computeNextExpandedState(
        makeInput({
          isCurrentlyExpanded: true,
          value: '',
          isComposerHeld: false,
        }),
      ),
    ).toBe(false);
  });

  it('still expands for attachments and newlines while the composer is held', () => {
    expect(
      computeNextExpandedState(makeInput({ value: '', isComposerHeld: true, hasAttachments: true })),
    ).toBe(true);
    expect(
      computeNextExpandedState(makeInput({ value: 'line 1\nline 2', isComposerHeld: true })),
    ).toBe(true);
  });

  it('applies hysteresis when expanded so boundary text does not oscillate', () => {
    const compactWidth = 300;
    const boundaryWidth = compactWidth * COLLAPSE_HYSTERESIS_RATIO + 5;

    // Inside hysteresis band -> remains expanded
    expect(
      computeNextExpandedState(
        makeInput({
          isCurrentlyExpanded: true,
          value: 'text near compact boundary',
          measuredTextWidth: boundaryWidth,
          compactInnerWidth: compactWidth,
        }),
      ),
    ).toBe(true);

    // Well below hysteresis threshold -> collapses back to compact
    expect(
      computeNextExpandedState(
        makeInput({
          isCurrentlyExpanded: true,
          value: 'short text',
          measuredTextWidth: compactWidth * COLLAPSE_HYSTERESIS_RATIO - 10,
          compactInnerWidth: compactWidth,
        }),
      ),
    ).toBe(false);
  });

  it('falls back to character count threshold when width measurements are unavailable', () => {
    const longText = 'a'.repeat(FALLBACK_COLLAPSE_MAX_CHARS + 1);
    const shortText = 'a'.repeat(FALLBACK_COLLAPSE_MAX_CHARS);

    expect(
      computeNextExpandedState(
        makeInput({
          isCurrentlyExpanded: true,
          value: longText,
          measuredTextWidth: null,
          compactInnerWidth: null,
        }),
      ),
    ).toBe(true);

    expect(
      computeNextExpandedState(
        makeInput({
          isCurrentlyExpanded: true,
          value: shortText,
          measuredTextWidth: null,
          compactInnerWidth: null,
        }),
      ),
    ).toBe(false);
  });
});
