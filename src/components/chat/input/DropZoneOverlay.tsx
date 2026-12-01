'use client';

import React from 'react';
import { ImagePlus, AlertCircle } from 'lucide-react';

interface DropZoneOverlayProps {
  /** Whether a file drag is currently hovering over the chat input. */
  isVisible: boolean;
  /** Whether image attachment is currently blocked. */
  isAttachDisabled?: boolean;
  /** Custom warning or state message when attachment is disabled. */
  disabledReason?: string;
  /** True when the parent input is in single-row compact pill mode. */
  isCompact?: boolean;
}

/**
 * Visual dropzone overlay displayed over the chat input when files are dragged
 * into the chat window. Styled using Milo design system tokens with subtle
 * animations and pointer-events-none to prevent event disruption.
 */
function DropZoneOverlay({
  isVisible,
  isAttachDisabled = false,
  disabledReason,
  isCompact = false,
}: DropZoneOverlayProps) {
  if (!isVisible) return null;

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 z-20 flex items-center justify-center rounded-[inherit] border-2 border-dashed backdrop-blur-md transition-all duration-200 animate-in fade-in zoom-in-95 ${
        isCompact ? 'flex-row gap-2 px-4 py-1' : 'flex-col gap-1.5 p-4'
      } ${
        isAttachDisabled
          ? 'border-danger/60 bg-danger-soft/40 text-danger'
          : 'border-primary bg-primary-soft/35 dark:bg-primary-soft/25 text-primary shadow-glow-primary/25'
      }`}
    >
      <div
        className={`flex items-center justify-center rounded-full border shadow-button shrink-0 ${
          isCompact ? 'w-6 h-6' : 'w-10 h-10'
        } ${
          isAttachDisabled
            ? 'bg-danger/10 border-danger/30 text-danger'
            : 'bg-primary/15 border-primary/30 text-primary'
        }`}
      >
        {isAttachDisabled ? (
          <AlertCircle className={`${isCompact ? 'w-3.5 h-3.5' : 'w-5 h-5'} animate-pulse`} />
        ) : (
          <ImagePlus className={`${isCompact ? 'w-3.5 h-3.5' : 'w-5 h-5'} animate-bounce`} />
        )}
      </div>

      <div className={isCompact ? 'flex items-center gap-2 min-w-0' : 'text-center'}>
        <p className="text-label font-bold tracking-tight truncate">
          {isAttachDisabled
            ? disabledReason || 'Image attachment unavailable'
            : 'Drop files here to attach'}
        </p>
        {!isCompact && (
          <p className="text-caption text-text-muted mt-0.5 font-medium">
            {isAttachDisabled
              ? 'Wait for the current operation to finish'
              : 'JPEG, PNG, WebP, GIF, PDF, or code • Up to 4 files'}
          </p>
        )}
      </div>
    </div>
  );
}

export default React.memo(DropZoneOverlay);
