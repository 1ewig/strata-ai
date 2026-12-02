'use client';

import React, { useState, useRef } from 'react';
import type { authClient } from '@/lib/auth/client';
import { ChevronUp, User as UserIcon } from 'lucide-react';
import { QUOTA_5H_LIMIT, QUOTA_WEEK_LIMIT } from '@/lib/limits';
import { useRateLimit } from '@/contexts/RateLimitContext';
import { useClickOutside } from '@/hooks/common/useClickOutside';
import { useIsMobile } from '@/hooks/common/useMediaQuery';
import BottomSheet from '@/components/ui/BottomSheet';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import AccountMenuPanel, { type AccountQuotaView } from './AccountMenuPanel';

type Session = typeof authClient.$Infer.Session;

export interface AccountMenuProps {
  /** The signed-in user's session (null for guests). */
  session: Session;
  /** Whether a sign-out request is in flight. */
  isSigningOut: boolean;
  /** Callback to sign the user out. */
  onSignOut: () => Promise<void>;
  /** Whether dark theme is currently enabled. */
  isDark: boolean;
  /** Callback to toggle between light and dark theme. */
  onToggleTheme: () => void;
}

/**
 * Unified account menu for the sidebar footer.
 * Features an account bar trigger that opens a floating dropup (a bottom sheet on mobile)
 * containing:
 * 1. Account profile details
 * 2. Usage quota status (5-hour and 7-day windows + reset countdown)
 * 3. Theme switch (Light / Dark segmented control)
 * 4. Sign-out action (with confirmation dialog) or sign-in link for guests.
 */
export default function AccountMenu({
  session,
  isSigningOut,
  onSignOut,
  isDark,
  onToggleTheme,
}: AccountMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [showSignOutConfirm, setShowSignOutConfirm] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const isMobile = useIsMobile();

  const closeMenu = () => setIsOpen(false);

  // Close dropup when clicking outside or pressing Escape (the mobile sheet handles its own dismissal)
  useClickOutside(containerRef, closeMenu, { triggerRef, enabled: isOpen && !isMobile });

  const { rateLimitData, isQuotaExhausted } = useRateLimit();

  const user = session?.user;
  const displayName = user?.name || user?.email?.split('@')[0] || 'User';
  const initial = displayName.charAt(0).toUpperCase();

  const handleSignOutClick = () => {
    closeMenu();
    setShowSignOutConfirm(true);
  };

  const handleConfirmSignOut = async () => {
    await onSignOut();
    setShowSignOutConfirm(false);
  };

  const quota: AccountQuotaView | null = rateLimitData
    ? {
        remaining5h: rateLimitData.remaining5h ?? QUOTA_5H_LIMIT,
        remainingWeek: rateLimitData.remainingWeek ?? QUOTA_WEEK_LIMIT,
        retryAfter: rateLimitData.retryAfter,
        isExhausted: isQuotaExhausted,
      }
    : null;

  const renderPanel = (touch: boolean) => (
    <AccountMenuPanel
      user={user}
      displayName={displayName}
      initial={initial}
      quota={quota}
      isSigningOut={isSigningOut}
      isDark={isDark}
      onToggleTheme={onToggleTheme}
      onSignOutClick={handleSignOutClick}
      onSignInClick={closeMenu}
      touch={touch}
    />
  );

  return (
    <>
      <div className="relative w-full" ref={containerRef}>
        {/* Mobile: bottom sheet / Desktop: floating dropup menu */}
        {isMobile ? (
          <BottomSheet isOpen={isOpen} onClose={closeMenu} ariaLabel="Account & settings" title="Account">
            <div className="px-1 pb-1">{renderPanel(true)}</div>
          </BottomSheet>
        ) : (
          isOpen && (
            <div
              className="absolute bottom-full left-0 right-0 mb-2 p-2.5 bg-surface-overlay border border-edge-raised rounded-xl shadow-card-lg z-50 animate-in fade-in zoom-in-95 duration-150"
              role="dialog"
              aria-label="Account & settings dropup"
            >
              {renderPanel(false)}
            </div>
          )
        )}

        {/* Account Bar Trigger Button */}
        <button
          ref={triggerRef}
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          aria-expanded={isOpen}
          aria-haspopup="dialog"
          className="group w-full flex items-center justify-between p-2 rounded-lg bg-surface-base hover:bg-surface-hover/50 active:scale-[0.98] border border-edge-default transition-all duration-150 text-left cursor-pointer"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            {user ? (
              <div className="w-7 h-7 rounded-full bg-primary-soft border border-primary/40 text-primary font-bold text-label flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105">
                {initial}
              </div>
            ) : (
              <div className="w-7 h-7 rounded-full bg-surface-elevated border border-edge-default text-text-muted flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105">
                <UserIcon className="w-3.5 h-3.5" />
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="text-label font-semibold text-text-bright truncate leading-none">
                {user ? displayName : 'Guest'}
              </p>
              <p className="text-micro text-text-muted truncate mt-0.5 leading-none">
                {user ? user.email : 'Settings & Quota'}
              </p>
            </div>
          </div>

          <ChevronUp
            className={`w-3.5 h-3.5 text-text-muted transition-transform duration-200 shrink-0 ml-2 ${
              isOpen ? 'rotate-180 text-text-primary' : ''
            }`}
          />
        </button>
      </div>

      <ConfirmDialog
        isOpen={showSignOutConfirm}
        title="Sign Out"
        description={`Are you sure you want to sign out of ${displayName}? Your local workspace data will remain safe in your browser.`}
        confirmLabel="Sign Out"
        cancelLabel="Cancel"
        variant="danger"
        isLoading={isSigningOut}
        onConfirm={handleConfirmSignOut}
        onCancel={() => setShowSignOutConfirm(false)}
      />
    </>
  );
}
