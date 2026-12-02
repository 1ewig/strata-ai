'use client';

import React from 'react';
import { Gauge } from 'lucide-react';
import {
  formatContextWindow,
  formatCost,
  formatTokens,
  type MessageTokenStats,
} from '@/lib/ai/token-usage';
import type { ContextWindowMetrics } from '@/hooks/chat/useContextWindowMetrics';

export interface MessageUsageDetailsProps {
  /** Per-turn token and cost metrics for the selected assistant reply. */
  messageStats?: MessageTokenStats | null;
  /** Conversation-level active context and session totals (latest reply only). */
  contextMetrics?: ContextWindowMetrics | null;
  /** Larger spacing for touch when rendered inside the mobile bottom sheet. */
  touch?: boolean;
}

function MetaRow({
  label,
  value,
  title,
  emphasize = false,
}: {
  label: string;
  value: string;
  title?: string;
  emphasize?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-2 text-micro">
      <span className="text-text-muted">{label}</span>
      <span
        className={`truncate ${emphasize ? 'font-medium text-text-secondary' : 'font-mono text-text-muted'}`}
        title={title}
      >
        {value}
      </span>
    </div>
  );
}

function OccupancySection({ metrics }: { metrics: ContextWindowMetrics }) {
  const fillClass = metrics.isNearLimit ? 'bg-warning' : 'bg-primary';
  const pctClass = metrics.isNearLimit
    ? 'text-warning font-semibold'
    : 'text-text-primary font-semibold';

  return (
    <div className="space-y-2">
      <div className="flex items-end justify-between gap-2">
        <span className="text-micro text-text-muted">
          {formatTokens(metrics.activeTokens)} / {formatContextWindow(metrics.contextWindow)}
        </span>
        <span className={`text-label tabular-nums leading-none ${pctClass}`}>{metrics.pct}%</span>
      </div>
      <div className="w-full bg-surface-elevated rounded-full h-1.5 overflow-hidden">
        <div
          className={`h-full transition-all duration-300 ${fillClass}`}
          style={{ width: `${metrics.pct}%` }}
        />
      </div>
      {metrics.isNearLimit && (
        <p className="text-micro text-warning">Approaching context limit — use /compact to free space.</p>
      )}
    </div>
  );
}

function ReplySection({ stats }: { stats: MessageTokenStats }) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="text-caption font-semibold text-text-primary">This reply</span>
          {stats.isCompactedSummary && (
            <span className="text-micro px-1.5 py-0.5 rounded-md bg-surface-elevated text-text-secondary shrink-0">
              Compacted
            </span>
          )}
        </div>
        <span className="text-label font-bold text-primary shrink-0 tabular-nums">
          {formatCost(stats.cost)}
        </span>
      </div>
      <div className="space-y-1.5">
        <MetaRow label="Model" value={stats.modelLabel} title={stats.modelLabel} emphasize />
        <MetaRow
          label="Input / Output"
          value={`${stats.inputTokens.toLocaleString()} / ${stats.outputTokens.toLocaleString()}`}
        />
        <MetaRow label="Turn total" value={stats.totalTokens.toLocaleString()} />
        {stats.hasMultiStepOverhead && (
          <MetaRow label="Multi-step API" value={stats.stepTotalTokens.toLocaleString()} />
        )}
      </div>
    </div>
  );
}

function SessionSection({ metrics }: { metrics: ContextWindowMetrics }) {
  return (
    <div className="space-y-2 pt-1">
      <div className="flex items-center justify-between gap-2">
        <span className="text-micro font-semibold uppercase tracking-wider text-text-muted">
          Session
        </span>
        <span className="text-micro font-medium text-text-secondary tabular-nums">
          {formatCost(metrics.totalCost)}
        </span>
      </div>
      <MetaRow label="Tokens" value={metrics.totalApiUsage.toLocaleString()} />
      {metrics.modelBreakdowns.length > 0 && (
        <div className="space-y-1 pt-1">
          {metrics.modelBreakdowns.map((m) => (
            <div key={m.modelId} className="flex items-center justify-between gap-2 text-micro">
              <span className="text-text-muted truncate" title={m.modelLabel}>
                {m.modelLabel}
              </span>
              <span className="font-mono text-text-muted shrink-0">{formatCost(m.cost)}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * Presentational usage breakdown shared by the desktop message popover and the
 * mobile bottom sheet. Occupancy leads on the latest turn; this-reply cost is
 * the one loud number; session totals stay muted.
 */
export default function MessageUsageDetails({
  messageStats,
  contextMetrics,
  touch = false,
}: MessageUsageDetailsProps) {
  if (!messageStats && !contextMetrics) return null;

  return (
    <div className={touch ? 'space-y-4' : 'space-y-3'}>
      {!touch && (
        <div className="flex items-center gap-1.5 px-0.5 text-micro font-mono text-text-muted uppercase tracking-wider border-b border-edge-default/60 pb-1.5">
          <Gauge className="w-3.5 h-3.5" />
          <span className="text-text-secondary font-medium">Usage</span>
        </div>
      )}

      {contextMetrics && <OccupancySection metrics={contextMetrics} />}
      {messageStats && <ReplySection stats={messageStats} />}
      {contextMetrics && (
        <div className={messageStats ? 'border-t border-edge-default pt-3' : ''}>
          <SessionSection metrics={contextMetrics} />
        </div>
      )}
    </div>
  );
}
