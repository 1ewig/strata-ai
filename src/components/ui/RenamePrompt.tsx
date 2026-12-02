'use client';

import React, { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Edit3, X } from 'lucide-react';
import BottomSheet from '@/components/ui/BottomSheet';
import { useHydrated } from '@/hooks/common/useHydrated';
import { useIsMobile } from '@/hooks/common/useMediaQuery';

export interface RenamePromptProps {
  /** Whether the prompt is visible. */
  isOpen: boolean;
  /** Heading shown above the input. */
  title: string;
  /** Visible label for the text field. */
  label: string;
  /** Pre-filled value when the prompt opens. */
  initialValue: string;
  /** Optional placeholder shown in the empty text field. */
  placeholder?: string;
  /** Validation error from the last save attempt. Hidden again once the user edits. */
  error: string | null;
  /** Label for the primary action button (default "Rename"). */
  confirmLabel?: string;
  /** Label for the cancellation button (default "Cancel"). */
  cancelLabel?: string;
  /** Callback fired with the current input value. Parent validates and may keep the prompt open. */
  onSubmit: (value: string) => void;
  /** Callback fired when the prompt is dismissed. */
  onCancel: () => void;
  /** When true (default), the pre-filled value is selected on open so typing replaces it. */
  selectOnOpen?: boolean;
}

interface RenamePromptFormProps {
  title: string;
  label: string;
  initialValue: string;
  placeholder?: string;
  error: string | null;
  confirmLabel: string;
  cancelLabel: string;
  onSubmit: (value: string) => void;
  onCancel: () => void;
  /** Dialog shows an icon tile and close button; sheet relies on the grab handle. */
  variant: 'dialog' | 'sheet';
  selectOnOpen: boolean;
}

/**
 * Shared rename form. Mounted only while the overlay is open so `initialValue` resets cleanly.
 */
function RenamePromptForm({
  title,
  label,
  initialValue,
  placeholder,
  error,
  confirmLabel,
  cancelLabel,
  onSubmit,
  onCancel,
  variant,
  selectOnOpen,
}: RenamePromptFormProps) {
  const [value, setValue] = useState(initialValue);
  const [isDirty, setIsDirty] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const inputId = useId();
  const errorId = useId();
  const titleId = useId();
  const showError = Boolean(error) && !isDirty;
  const isSheet = variant === 'sheet';

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const input = inputRef.current;
      if (!input) return;
      input.focus();
      if (selectOnOpen) {
        input.select();
      } else {
        const end = input.value.length;
        input.setSelectionRange(end, end);
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [selectOnOpen]);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    setIsDirty(false);
    onSubmit(value);
  };

  return (
    <form onSubmit={handleSubmit}>
      {isSheet ? null : (
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 bg-primary-soft text-primary border border-primary/30">
              <Edit3 className="w-5 h-5" />
            </div>
            <h3 id={titleId} className="text-subheading font-display font-bold text-text-bright">
              {title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="p-1.5 text-text-muted hover:text-text-primary hover:bg-surface-elevated active:scale-90 rounded-lg transition-all duration-150 cursor-pointer"
            aria-label="Close dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <div className={isSheet ? 'px-1' : 'mt-4'}>
        <label htmlFor={inputId} className="block text-label font-medium text-text-secondary">
          {label}
        </label>
        <input
          ref={inputRef}
          id={inputId}
          type="text"
          value={value}
          placeholder={placeholder}
          onChange={(event) => {
            setValue(event.target.value);
            setIsDirty(true);
          }}
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              event.preventDefault();
              onCancel();
            }
          }}
          aria-invalid={showError}
          aria-describedby={showError ? errorId : undefined}
          className="mt-1.5 w-full bg-surface-overlay border border-edge-raised rounded-xl px-3 py-2.5 text-label text-text-bright focus:outline-none focus:border-primary"
        />
        {showError && (
          <p id={errorId} role="alert" className="mt-1.5 text-micro text-danger">
            {error}
          </p>
        )}
      </div>

      <div className={`flex items-center justify-end gap-2.5 flex-row ${isSheet ? 'mt-5 px-1' : 'mt-6'}`}>
        <button
          type="button"
          onClick={onCancel}
          className="flex-1 sm:flex-initial sm:w-auto px-4 py-2.5 rounded-xl text-label font-medium text-text-muted hover:text-text-primary hover:bg-surface-hover/60 border border-edge-raised active:scale-95 transition-all duration-150 cursor-pointer text-center"
        >
          {cancelLabel}
        </button>
        <button
          type="submit"
          className="flex-1 sm:flex-initial sm:w-auto px-5 py-2.5 rounded-xl text-label font-semibold shadow-button active:scale-95 transition-all duration-150 cursor-pointer text-center bg-primary hover:bg-primary-hover text-surface"
        >
          {confirmLabel}
        </button>
      </div>
    </form>
  );
}

interface DesktopModalLayerProps {
  title: string;
  onCancel: () => void;
  children: React.ReactNode;
}

function DesktopModalLayer({ title, onCancel, children }: DesktopModalLayerProps) {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onCancel]);

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <motion.div
        key="rename-prompt-backdrop"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onCancel}
        className="fixed inset-0 bg-scrim backdrop-blur-xs z-[100]"
      />
      <motion.div
        key="rename-prompt-card"
        initial={{ opacity: 0, scale: 0.95, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 8 }}
        transition={{ type: 'spring', damping: 25, stiffness: 300 }}
        className="relative w-full max-w-md bg-surface-raised border border-edge-raised rounded-2xl shadow-card-lg p-5 sm:p-6 z-[101] my-auto text-left"
      >
        {children}
      </motion.div>
    </div>
  );
}

/**
 * Rename prompt: a centered modal on tablet/desktop and a bottom sheet on mobile.
 * Chrome only — parents own which item is being renamed and whether the value is valid.
 */
export default function RenamePrompt({
  isOpen,
  title,
  label,
  initialValue,
  placeholder,
  error,
  confirmLabel = 'Rename',
  cancelLabel = 'Cancel',
  onSubmit,
  onCancel,
  selectOnOpen = true,
}: RenamePromptProps) {
  const isHydrated = useHydrated();
  const isMobile = useIsMobile();

  if (!isHydrated) return null;

  const form = (
    <RenamePromptForm
      title={title}
      label={label}
      initialValue={initialValue}
      placeholder={placeholder}
      error={error}
      confirmLabel={confirmLabel}
      cancelLabel={cancelLabel}
      onSubmit={onSubmit}
      onCancel={onCancel}
      variant={isMobile ? 'sheet' : 'dialog'}
      selectOnOpen={selectOnOpen}
    />
  );

  if (isMobile) {
    return (
      <BottomSheet isOpen={isOpen} onClose={onCancel} ariaLabel={title} title={title} autoFocus={false}>
        <div className="px-1 pb-1">{form}</div>
      </BottomSheet>
    );
  }

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <DesktopModalLayer key="rename-prompt" title={title} onCancel={onCancel}>
          {form}
        </DesktopModalLayer>
      )}
    </AnimatePresence>,
    document.body,
  );
}
