'use client';

import { useState, useRef, useEffect, useLayoutEffect, useCallback } from 'react';
import { computeNextExpandedState } from '@/lib/chat/input-layout';

const MAX_TEXTAREA_HEIGHT = 160;
const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

export interface UseCompactInputExpansionOptions {
  textareaRef: React.RefObject<HTMLTextAreaElement | null>;
  value: string;
  hasAttachments: boolean;
  hasAttachError: boolean;
  isBlocked: boolean;
  isCompacting: boolean;
  /** When true (mobile), focusing the textarea expands the composer until pointerdown outside it. */
  expandOnFocus?: boolean;
}

/**
 * Manages the transition between compact single-row pill mode and two-row
 * expanded mode, alongside textarea auto-resizing up to MAX_TEXTAREA_HEIGHT.
 */
export function useCompactInputExpansion({
  textareaRef,
  value,
  hasAttachments,
  hasAttachError,
  isBlocked,
  isCompacting,
  expandOnFocus = false,
}: UseCompactInputExpansionOptions) {
  const gridRef = useRef<HTMLDivElement | null>(null);
  const leftSlotRef = useRef<HTMLDivElement | null>(null);
  const rightSlotRef = useRef<HTMLDivElement | null>(null);
  const measureCtxRef = useRef<CanvasRenderingContext2D | null>(null);

  const [isExpanded, setIsExpanded] = useState(
    () => hasAttachments || hasAttachError || isBlocked || isCompacting || value.includes('\n'),
  );
  const [isComposerHeld, setIsComposerHeld] = useState(false);
  const [resizeTick, setResizeTick] = useState(0);

  useEffect(() => {
    if (!expandOnFocus) setIsComposerHeld(false);
  }, [expandOnFocus]);

  const handleTextareaFocus = useCallback(() => {
    if (expandOnFocus) setIsComposerHeld(true);
  }, [expandOnFocus]);

  // Release the focus-expand hold on pointerdown outside the composer (not on
  // textarea blur — mobile relatedTarget is often null, and attach/model live
  // inside the grid). Also blur so focus-within chrome and the keyboard drop.
  useEffect(() => {
    if (!expandOnFocus || !isComposerHeld) return;

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (gridRef.current && !gridRef.current.contains(target)) {
        setIsComposerHeld(false);
        textareaRef.current?.blur();
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, [expandOnFocus, isComposerHeld, textareaRef]);

  // Re-evaluate compact fit when the input container width changes (viewport/drawer resize).
  useEffect(() => {
    const el = gridRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;

    let lastWidth = el.clientWidth;
    const observer = new ResizeObserver((entries) => {
      const nextWidth = entries[0]?.contentRect.width ?? el.clientWidth;
      if (Math.abs(nextWidth - lastWidth) > 1) {
        lastWidth = nextWidth;
        setResizeTick((tick) => tick + 1);
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const measureCompactInnerWidth = useCallback((): number | null => {
    const grid = gridRef.current;
    const left = leftSlotRef.current;
    const right = rightSlotRef.current;
    const ta = textareaRef.current;
    if (!grid || !left || !right || !ta) return null;

    const gridStyle = window.getComputedStyle(grid);
    const taStyle = window.getComputedStyle(ta);
    const gridPadX =
      (parseFloat(gridStyle.paddingLeft) || 0) + (parseFloat(gridStyle.paddingRight) || 0);
    const colGap = parseFloat(gridStyle.columnGap) || 0;
    const taPadX =
      (parseFloat(taStyle.paddingLeft) || 0) + (parseFloat(taStyle.paddingRight) || 0);

    const slotWidth =
      grid.clientWidth - gridPadX - left.offsetWidth - right.offsetWidth - colGap * 2 - taPadX;
    return slotWidth > 0 ? slotWidth : null;
  }, [textareaRef]);

  const measureSingleLineTextWidth = useCallback(
    (ta: HTMLTextAreaElement, text: string): number | null => {
      if (!text || text.includes('\n')) return null;
      if (!measureCtxRef.current) {
        measureCtxRef.current = document.createElement('canvas').getContext('2d');
      }
      const ctx = measureCtxRef.current;
      if (!ctx) return null;

      const cs = window.getComputedStyle(ta);
      ctx.font = cs.font || `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
      return ctx.measureText(text).width;
    },
    [],
  );

  useIsomorphicLayoutEffect(() => {
    const ta = textareaRef.current;

    let isCompactOverflowing = false;
    let measuredTextWidth: number | null = null;
    let compactInnerWidth: number | null = null;

    if (ta) {
      ta.style.height = 'auto';

      if (!isExpanded) {
        const cs = window.getComputedStyle(ta);
        const parsedLineHeight = parseFloat(cs.lineHeight);
        const fontSize = parseFloat(cs.fontSize) || 16;
        const lineHeight = Number.isFinite(parsedLineHeight) ? parsedLineHeight : fontSize * 1.5;
        const padY = (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0);
        const singleLineLimit = Math.ceil(lineHeight + padY + 4);
        isCompactOverflowing = ta.scrollHeight > singleLineLimit;
      }

      measuredTextWidth = measureSingleLineTextWidth(ta, value);
      compactInnerWidth = measureCompactInnerWidth();
    }

    const nextExpanded = computeNextExpandedState({
      isCurrentlyExpanded: isExpanded,
      value,
      hasAttachments,
      hasAttachError,
      isBlocked,
      isCompacting,
      isComposerHeld,
      isCompactOverflowing,
      measuredTextWidth,
      compactInnerWidth,
    });

    if (nextExpanded !== isExpanded) {
      setIsExpanded(nextExpanded);
      return;
    }

    if (ta) {
      ta.style.height = !isExpanded && value.length === 0
        ? ''
        : `${Math.min(ta.scrollHeight, MAX_TEXTAREA_HEIGHT)}px`;
    }
  }, [
    textareaRef,
    value,
    hasAttachments,
    hasAttachError,
    isBlocked,
    isCompacting,
    isComposerHeld,
    isExpanded,
    resizeTick,
    measureCompactInnerWidth,
    measureSingleLineTextWidth,
  ]);

  return {
    isExpanded,
    gridRef,
    leftSlotRef,
    rightSlotRef,
    handleTextareaFocus,
  };
}
