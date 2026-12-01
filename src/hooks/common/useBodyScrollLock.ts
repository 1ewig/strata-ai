'use client';

import { useEffect } from 'react';

/** Prevents the page behind an open overlay from scrolling while mounted. */
export function useBodyScrollLock(enabled = true) {
  useEffect(() => {
    if (!enabled) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [enabled]);
}
