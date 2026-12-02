'use client';

import React, { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  AnimatePresence,
  motion,
  useDragControls,
  type PanInfo,
} from 'motion/react';
import {
  sheetBackdropVariants,
  sheetDragProps,
  sheetPanelVariants,
} from '@/constants/animations';
import { shouldDismissSheet } from '@/lib/ui/sheet-gesture';
import { useBodyScrollLock } from '@/hooks/common/useBodyScrollLock';
import { useHydrated } from '@/hooks/common/useHydrated';
import { useKeyboardInset } from '@/hooks/common/useKeyboardInset';

export interface BottomSheetProps {
  /** Whether the sheet is visible. */
  isOpen: boolean;
  /** Fired on backdrop tap, Escape, or a drag past the dismissal threshold. */
  onClose: () => void;
  /** Accessible name announced for the dialog. */
  ariaLabel: string;
  /** Centered title under the grab handle. Defaults to `ariaLabel`. */
  title?: string;
  /**
   * Move focus into the sheet when it opens (default true). Disable for sheets that
   * accompany a focused text field, such as autocomplete menus.
   */
  autoFocus?: boolean;
  children: React.ReactNode;
}

interface SheetLayerProps extends Omit<BottomSheetProps, 'isOpen'> {}

/** Mounted only while open so scroll lock, key handling, and viewport tracking are scoped to it. */
function SheetLayer({
  onClose,
  ariaLabel,
  title = ariaLabel,
  autoFocus = true,
  children,
}: SheetLayerProps) {
  const headingId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const dragControls = useDragControls();
  const keyboardInset = useKeyboardInset();

  useBodyScrollLock();

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  useEffect(() => {
    if (autoFocus) panelRef.current?.focus({ preventScroll: true });
  }, [autoFocus]);

  const handleDragEnd = (_event: PointerEvent | MouseEvent | TouchEvent, info: PanInfo) => {
    const shouldClose = shouldDismissSheet({
      offsetY: info.offset.y,
      velocityY: info.velocity.y,
      sheetHeight: panelRef.current?.offsetHeight ?? 0,
    });
    if (shouldClose) onClose();
  };

  return (
    <div data-bottom-sheet="true" className="fixed inset-0 z-[100]">
      <motion.div
        key="bottom-sheet-backdrop"
        variants={sheetBackdropVariants}
        initial="hidden"
        animate="visible"
        exit="exit"
        onClick={onClose}
        className="absolute inset-0 bg-scrim backdrop-blur-xs"
      />

      <motion.div
        key="bottom-sheet-panel"
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={headingId}
        tabIndex={-1}
        variants={sheetPanelVariants}
        initial="hidden"
        animate="visible"
        exit="exit"
        {...sheetDragProps}
        dragControls={dragControls}
        onDragEnd={handleDragEnd}
        style={{ bottom: keyboardInset }}
        className="absolute inset-x-0 flex max-h-[85dvh] flex-col rounded-t-2xl border-t border-edge-raised bg-surface-raised shadow-card-lg outline-none"
      >
        <div className="flex shrink-0 flex-col">
          {/* Grab handle: the only drag origin, so content scrolling never starts a dismiss. */}
          <div
            className="flex cursor-grab touch-none justify-center pt-3 pb-2 active:cursor-grabbing"
            onPointerDown={(event) => dragControls.start(event)}
          >
            <span className="h-1 w-10 rounded-full bg-edge-hover" />
          </div>
          <h2
            id={headingId}
            className="px-4 pb-2.5 text-center text-label font-semibold text-text-primary tracking-tight"
          >
            {title}
          </h2>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          {children}
        </div>
      </motion.div>
    </div>
  );
}

/**
 * Mobile bottom sheet rendered into `document.body` (escaping transformed ancestors).
 * Slides up over a scrim with a centered title under the grab handle, lifts above
 * the on-screen keyboard, and dismisses by backdrop tap, Escape, or dragging the handle down.
 */
export default function BottomSheet({ isOpen, ...layerProps }: BottomSheetProps) {
  const isHydrated = useHydrated();
  if (!isHydrated) return null;

  return createPortal(
    <AnimatePresence>{isOpen && <SheetLayer key="bottom-sheet" {...layerProps} />}</AnimatePresence>,
    document.body,
  );
}
