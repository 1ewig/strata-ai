'use client';

import { useMemo } from 'react';
import { MODELS, type ModelOption } from '@/lib/ai/models';
import { NEAR_LIMIT_PERCENT } from '@/lib/limits';
import type { ConversationTokenMetrics } from '@/lib/ai/token-usage';

export interface ContextWindowMetrics {
  modelOption: ModelOption;
  contextWindow: number;
  activeTokens: number;
  inputTokens: number;
  outputTokens: number;
  totalApiUsage: number;
  totalCost: number;
  modelBreakdowns: ConversationTokenMetrics['modelBreakdowns'];
  pct: number;
  isNearLimit: boolean;
}

/**
 * Maps session token totals onto the active model's window for UI occupancy.
 * Returns `null` until a turn has reported usage, so callers can pass the
 * result straight down without a second guard.
 */
export function useContextWindowMetrics(
  model?: string,
  tokenUsage?: ConversationTokenMetrics | null
): ContextWindowMetrics | null {
  return useMemo(() => {
    if (!tokenUsage) return null;

    const modelOption = MODELS.find((m) => m.id === model) || MODELS[0];
    const { contextWindow } = modelOption;

    const activeTokens = tokenUsage.active.totalTokens;
    const inputTokens = tokenUsage.active.inputTokens;
    const outputTokens = tokenUsage.active.outputTokens;
    const totalApiUsage = tokenUsage.session.totalApiTokens;
    const totalCost = tokenUsage.totalCost;
    const modelBreakdowns = tokenUsage.modelBreakdowns;

    const pct =
      contextWindow > 0
        ? Math.min(100, Math.round((activeTokens / contextWindow) * 100))
        : 0;

    const isNearLimit = pct >= NEAR_LIMIT_PERCENT;

    return {
      modelOption,
      contextWindow,
      activeTokens,
      inputTokens,
      outputTokens,
      totalApiUsage,
      totalCost,
      modelBreakdowns,
      pct,
      isNearLimit,
    };
  }, [model, tokenUsage]);
}
