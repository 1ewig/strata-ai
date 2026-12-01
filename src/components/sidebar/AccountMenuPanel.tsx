import Link from 'next/link';
import { LogOut, LogIn, Loader2, Sun, Moon, User as UserIcon } from 'lucide-react';
import { QUOTA_5H_LIMIT, QUOTA_WEEK_LIMIT } from '@/lib/limits';

/** Quota figures shown in the account panel. */
export interface AccountQuotaView {
  remaining5h: number;
  remainingWeek: number;
  /** Seconds until the quota window frees a slot, when exhausted. */
  retryAfter?: number | null;
  isExhausted: boolean;
}

/** Props for the account menu's body. */
export interface AccountMenuPanelProps {
  /** Signed-in user, or null/undefined for guests. */
  user?: { email?: string | null } | null;
  displayName: string;
  initial: string;
  /** Null hides the quota section (no data loaded yet). */
  quota: AccountQuotaView | null;
  isSigningOut: boolean;
  isDark: boolean;
  onToggleTheme: () => void;
  onSignOutClick: () => void;
  onSignInClick: () => void;
  /** Larger controls for touch when rendered inside the mobile bottom sheet. */
  touch?: boolean;
}

/**
 * Presentational account menu body: profile, usage quota, theme switch, and auth action.
 * Shared by the sidebar dropup and the mobile bottom sheet.
 */
export default function AccountMenuPanel({
  user,
  displayName,
  initial,
  quota,
  isSigningOut,
  isDark,
  onToggleTheme,
  onSignOutClick,
  onSignInClick,
  touch = false,
}: AccountMenuPanelProps) {
  const themeButtonPadding = touch ? 'py-2.5' : 'py-1';
  const actionPadding = touch ? 'py-3' : 'py-1.5';

  const quotaColorClass =
    quota?.isExhausted || quota?.remaining5h === 0
      ? 'text-danger'
      : quota && quota.remaining5h <= 2
        ? 'text-warning'
        : 'text-primary';

  return (
    <div className="space-y-2.5 select-none">
      {/* Section 1: Account Details */}
      {user ? (
        <div className="flex items-center gap-2.5 px-1 py-0.5">
          <div className="w-8 h-8 rounded-full bg-primary-soft border border-primary/40 text-primary font-bold text-label flex items-center justify-center shrink-0">
            {initial}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-label font-semibold text-text-bright truncate leading-tight">
              {displayName}
            </p>
            <p className="text-micro text-text-muted truncate mt-0.5 leading-tight">
              {user.email}
            </p>
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-2.5 px-1 py-0.5">
          <div className="w-8 h-8 rounded-full bg-surface-elevated border border-edge-default text-text-secondary flex items-center justify-center shrink-0">
            <UserIcon className="w-4 h-4" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-label font-semibold text-text-bright truncate leading-tight">
              Guest User
            </p>
            <p className="text-micro text-text-muted truncate mt-0.5 leading-tight">
              Sign in to sync quota & history
            </p>
          </div>
        </div>
      )}

      <div className="border-t border-edge-default" />

      {/* Section 2: Usage Quota */}
      {quota && (
        <>
          <div className="space-y-1.5 px-1">
            <div className="flex items-center justify-between text-caption">
              <span className="font-semibold text-text-bright">Usage Quota</span>
              {quota.isExhausted ? (
                <span className="text-micro font-semibold uppercase px-1.5 py-0.5 rounded bg-danger-soft text-danger">
                  Exhausted
                </span>
              ) : (
                <span className="text-micro font-medium px-1.5 py-0.5 rounded bg-surface-elevated text-text-secondary">
                  Active
                </span>
              )}
            </div>

            <div className="space-y-1 text-caption text-text-muted">
              <div className="flex items-center justify-between">
                <span>5-hour window:</span>
                <span className={`font-semibold ${quotaColorClass}`}>
                  {quota.remaining5h} of {QUOTA_5H_LIMIT} left
                </span>
              </div>

              <div className="flex items-center justify-between pt-0.5">
                <span>7-day window:</span>
                <span
                  className={`font-medium ${quota.remainingWeek === 0 ? 'text-danger' : 'text-text-primary'}`}
                >
                  {quota.remainingWeek} of {QUOTA_WEEK_LIMIT} left
                </span>
              </div>

              {quota.retryAfter && (
                <div className="pt-1 border-t border-edge-default text-micro text-danger flex items-center justify-between font-medium">
                  <span>Resets in:</span>
                  <span>~{Math.ceil(quota.retryAfter / 60)} minutes</span>
                </div>
              )}
            </div>
          </div>

          <div className="border-t border-edge-default" />
        </>
      )}

      {/* Section 3: Theme Switch */}
      <div className="space-y-1.5 px-1">
        <span className="text-caption font-semibold text-text-bright block">Theme</span>
        <div className="grid grid-cols-2 gap-1 p-0.5 bg-surface-elevated border border-edge-default rounded-lg">
          <button
            type="button"
            onClick={() => {
              if (isDark) onToggleTheme();
            }}
            className={`flex items-center justify-center gap-1.5 ${themeButtonPadding} px-2 rounded-md text-caption transition-all duration-150 cursor-pointer ${
              !isDark
                ? 'bg-surface-raised text-text-bright shadow-button font-semibold'
                : 'text-text-muted hover:text-text-primary'
            }`}
            aria-pressed={!isDark}
          >
            <Sun className="w-3.5 h-3.5 text-secondary" />
            <span>Light</span>
          </button>
          <button
            type="button"
            onClick={() => {
              if (!isDark) onToggleTheme();
            }}
            className={`flex items-center justify-center gap-1.5 ${themeButtonPadding} px-2 rounded-md text-caption transition-all duration-150 cursor-pointer ${
              isDark
                ? 'bg-surface-raised text-text-bright shadow-button font-semibold'
                : 'text-text-muted hover:text-text-primary'
            }`}
            aria-pressed={isDark}
          >
            <Moon className="w-3.5 h-3.5 text-text-primary" />
            <span>Dark</span>
          </button>
        </div>
      </div>

      <div className="border-t border-edge-default" />

      {/* Section 4: Auth Action */}
      {user ? (
        <button
          type="button"
          onClick={onSignOutClick}
          disabled={isSigningOut}
          className={`w-full flex items-center justify-center gap-2 px-2.5 ${actionPadding} text-caption font-medium text-danger hover:bg-danger-soft active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition-all duration-150 cursor-pointer`}
        >
          {isSigningOut ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>Signing out...</span>
            </>
          ) : (
            <>
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </>
          )}
        </button>
      ) : (
        <Link
          href="/auth/signin"
          onClick={onSignInClick}
          className={`w-full flex items-center justify-center gap-2 px-3 ${actionPadding} bg-surface-elevated hover:bg-surface-hover active:scale-[0.98] text-text-bright border border-edge-raised rounded-lg text-caption font-semibold shadow-button transition-all duration-150`}
        >
          <LogIn className="w-3.5 h-3.5 text-primary" />
          <span>Sign In / Sign Up</span>
        </Link>
      )}
    </div>
  );
}
