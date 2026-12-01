'use client';

import { useCallback, useSyncExternalStore } from 'react';

/** Matches viewports below Tailwind's `sm` breakpoint (40rem / 640px). */
export const MOBILE_MEDIA_QUERY = '(max-width: 639.98px)';

/**
 * Subscribes to a CSS media query. Renders `false` on the server and during
 * hydration, then reflects the live match state and updates on change.
 */
export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const mql = window.matchMedia(query);
      mql.addEventListener('change', onChange);
      return () => mql.removeEventListener('change', onChange);
    },
    [query],
  );

  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false,
  );
}

/** True below the `sm` breakpoint, where popovers render as bottom sheets. */
export function useIsMobile(): boolean {
  return useMediaQuery(MOBILE_MEDIA_QUERY);
}
