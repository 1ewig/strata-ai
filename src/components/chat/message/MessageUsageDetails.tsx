'use client';

import React from 'react';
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
}

/**
 * Presentational usage breakdown shared by the desktop message popover and the
 * mobile bottom sheet: renders per-reply token/cost stats and, for the latest
 * reply, active context window occupancy and session totals.
 */
export default function MessageUsageDetails({
  messageStats,
  contextMetrics,
}: MessageUsageDetailsProps) {
  if (!messageStats && !contextMetrics) return null;

  return (
    <div className="space-y-3">
      {messageStats && (
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-edge-default">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="font-semibold text-text-primary">This Reply</span>
              {messageStats.isCompactedSummary && (
                <span className="text-micro px-1.5 py-0.5 rounded-md bg-surface-elevated text-text-secondary shrink-0">
                  Compacted
                </span>
              )}
            </div>
            <span className="font-bold text-primary shrink-0">
              {formatCost(messageStats.cost)}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2 text-micro">
            <span className="text-text-muted">Model</span>
            <span className="text-text-secondary font-medium truncate" title={messageStats.modelLabel}>
              {messageStats.modelLabel}
            </span>
          </div>

          <div className="space-y-1.5 font-mono text-micro">
            <div className="flex justify-between gap-2">
              <span className="text-text-muted font-sans">Input / Output</span>
              <span>
                {messageStats.inputTokens.toLocaleString()} /{' '}
                {messageStats.outputTokens.toLocaleString()}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-text-muted font-sans">Turn Total</span>
              <span className="font-semibold text-text-primary">
                {messageStats.totalTokens.toLocaleString()}
              </span>
            </div>
            {messageStats.hasMultiStepOverhead && (
              <div className="flex justify-between gap-2">
                <span className="text-text-muted font-sans">Multi-step API</span>
                <span className="text-text-secondary">
                  {messageStats.stepTotalTokens.toLocaleString()}
                </span>
              </div>
            )}
          </div>
        </div>
      )}

      {contextMetrics && (
        <div className={`space-y-2.5 ${messageStats ? 'pt-2.5 border-t border-edge-default' : ''}`}>
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-text-primary">Conversation Context</span>
            <span className="font-bold text-primary">{formatCost(contextMetrics.totalCost)}</span>
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between text-micro text-text-muted">
              <span>
                {formatTokens(contextMetrics.activeTokens)} /{' '}
                {formatContextWindow(contextMetrics.contextWindow)}
              </span>
              <span className={contextMetrics.isNearLimit ? 'text-warning font-semibold' : ''}>
                {contextMetrics.pct}%
              </span>
            </div>
            <div className="w-full bg-surface-elevated rounded-full h-1.5 overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${
                  contextMetrics.isNearLimit ? 'bg-warning' : 'bg-primary'
                }`}
                style={{ width: `${contextMetrics.pct}%` }}
              />
            </div>
            {contextMetrics.isNearLimit && (
              <p className="text-micro text-warning pt-0.5">
                Approaching context limit — use /compact to free space.
              </p>
            )}
          </div>

          <div className="space-y-1.5 font-mono text-micro">
            <div className="flex justify-between gap-2">
              <span className="text-text-muted font-sans">Session Tokens</span>
              <span className="font-semibold text-text-primary">
                {contextMetrics.totalApiUsage.toLocaleString()}
              </span>
            </div>
          </div>

          {contextMetrics.modelBreakdowns.length > 0 && (
            <div className="pt-2 border-t border-edge-default space-y-1.5">
              <span className="text-micro font-semibold uppercase text-text-muted tracking-wider block">
                Cost Breakdown
              </span>
              <div className="space-y-1">
                {contextMetrics.modelBreakdowns.map((m) => (
                  <div key={m.modelId} className="flex items-center justify-between text-micro">
                    <span className="text-text-muted truncate max-w-[160px]" title={m.modelLabel}>
                      {m.modelLabel}
                    </span>
                    <span className="font-mono font-medium">{formatCost(m.cost)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
