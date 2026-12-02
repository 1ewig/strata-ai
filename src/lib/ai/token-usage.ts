import { LanguageModelUsage, type UIMessage } from 'ai';

/**
 * Metadata attached to assistant messages via the AI SDK `messageMetadata`
 * stream option. Carries the provider-reported token usage for the run so the
 * client never needs a character-based token estimator.
 */
export interface ChatMetadata {
  /** Active context window usage snapshot at the completion of this turn. */
  usage?: LanguageModelUsage;
  /** Aggregate multi-step API execution tokens across all tool iterations in this turn. */
  stepTotalUsage?: LanguageModelUsage;
  modelId?: string;
  /** True when this message is a context compaction summary (created via the /compact slash command). */
  isCompactedSummary?: boolean;
  /** True when context compaction attempted to run but failed. */
  isCompactionFailed?: boolean;
}

/** Complete UI chat message with attached Strata metadata. */
export type ChatMessage = UIMessage<unknown>;

/** Active context window usage for the current conversation state. */
export interface ActiveContextUsage {
  /** Prompt tokens (system prompt + workspace metadata + history + latest prompt). */
  inputTokens: number;
  /** Generated tokens in the latest assistant response. */
  outputTokens: number;
  /** Total tokens currently occupying the context window (input + output). */
  totalTokens: number;
  /** Percentage of the model's context window consumed (0 - 100). */
  percentUsed: number;
  /** Remaining headroom in tokens before hitting the context window limit. */
  remainingTokens: number;
}

import { MODELS, getModelPricing } from '@/lib/ai/models';

/** Per-model token volume and cost breakdown for a conversation. */
export interface ModelUsageStats {
  modelId: string;
  modelLabel: string;
  turnCount: number;
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  apiTokens: number;
  cost: number;
}

/** Cumulative session metrics across the conversation lifetime. */
export interface SessionTokenUsage {
  /** Sum of all generated assistant tokens in this conversation. */
  totalOutputTokens: number;
  /** Sum of all API tokens processed across all turns. */
  totalApiTokens: number;
  /** Total number of assistant turns with reported usage. */
  turnCount: number;
}

/** Unified token metrics combining active context, session metrics, and dollar cost breakdown. */
export interface ConversationTokenMetrics {
  /** Active context window utilization (Claude Code / OpenCode / Codex standard). */
  active: ActiveContextUsage;
  /** Lifetime session output and API metrics. */
  session: SessionTokenUsage;
  /** Total estimated dollar cost across all turns and models in this conversation. */
  totalCost: number;
  /** Distinct list of model labels used in this conversation. */
  modelsUsed: string[];
  /** Detailed token and dollar cost breakdown grouped by model. */
  modelBreakdowns: ModelUsageStats[];
}

/** Token usage and estimated cost stats for a single assistant message turn. */
export interface MessageTokenStats {
  modelId: string;
  modelLabel: string;
  /** Prompt/context input tokens on the final step of this turn. */
  inputTokens: number;
  /** Generated output tokens on the final step of this turn. */
  outputTokens: number;
  /** Total context tokens at the end of this turn (input + output on the final step). */
  totalTokens: number;
  /** Aggregate input tokens across all steps in this turn. */
  stepInputTokens: number;
  /** Aggregate output tokens across all steps in this turn. */
  stepOutputTokens: number;
  /** Aggregate API tokens consumed across all steps in this turn. */
  stepTotalTokens: number;
  /** True when multi-step tool execution consumed more tokens than the final step alone. */
  hasMultiStepOverhead: boolean;
  /** Estimated USD cost for this turn based on aggregate step execution usage. */
  cost: number;
  /** True when this message is a successful context compaction summary. */
  isCompactedSummary: boolean;
}

/**
 * Calculates the dollar cost for a specific model based on input and output tokens.
 * @param modelId - The model ID used for inference.
 * @param inputTokens - Prompt and context input tokens.
 * @param outputTokens - Generated output and reasoning tokens.
 */
export function calculateTokenCost(
  modelId: string,
  inputTokens: number,
  outputTokens: number
): number {
  const pricing = getModelPricing(modelId);
  const inputCost = (inputTokens / 1_000_000) * pricing.inputPerMillion;
  const outputCost = (outputTokens / 1_000_000) * pricing.outputPerMillion;
  return inputCost + outputCost;
}

/**
 * Formats a dollar cost for compact UI display (e.g. "$0.0014" or "<$0.0001").
 * @param costInUSD - Cost in US dollars.
 */
export function formatCost(costInUSD: number): string {
  if (!costInUSD || costInUSD <= 0) return '$0.00';
  if (costInUSD < 0.0001) return '<$0.0001';
  if (costInUSD < 0.01) return `$${costInUSD.toFixed(4)}`;
  return `$${costInUSD.toFixed(3)}`;
}

/** Extracts per-turn token counts, model label, and cost from assistant metadata. */
function resolveTurnUsage(metadata: ChatMetadata) {
  const usage = metadata.usage!;
  const inputTokens = usage.inputTokens ?? 0;
  const outputTokens = usage.outputTokens ?? 0;
  const totalTokens = usage.totalTokens ?? inputTokens + outputTokens;

  // Multi-step tool calls consume stepTotalUsage across passes; compute cost from execution usage.
  const stepUsage = metadata.stepTotalUsage;
  const stepInputTokens = stepUsage?.inputTokens ?? inputTokens;
  const stepOutputTokens = stepUsage?.outputTokens ?? outputTokens;
  const stepTotalTokens = stepUsage?.totalTokens ?? totalTokens;
  const modelId = metadata.modelId || 'gemini-3.5-flash-lite';
  const modelLabel = MODELS.find((m) => m.id === modelId)?.label || modelId;
  const cost = calculateTokenCost(modelId, stepInputTokens, stepOutputTokens);

  return {
    modelId,
    modelLabel,
    inputTokens,
    outputTokens,
    totalTokens,
    stepInputTokens,
    stepOutputTokens,
    stepTotalTokens,
    cost,
  };
}

/**
 * Computes per-turn token usage, model metadata, and estimated cost for a single
 * assistant message.
 *
 * @param metadata - Assistant `ChatMetadata` attached at stream completion.
 * @returns Single-turn stats, or `null` when usage metadata is absent or zero.
 */
export function getMessageTokenStats(metadata?: ChatMetadata): MessageTokenStats | null {
  if (!metadata?.usage) return null;

  const turn = resolveTurnUsage(metadata);
  const stepTotalTokens =
    metadata.stepTotalUsage && metadata.stepTotalUsage.totalTokens === undefined
      ? turn.stepInputTokens + turn.stepOutputTokens
      : turn.stepTotalTokens;

  if (turn.totalTokens <= 0 && stepTotalTokens <= 0) {
    return null;
  }

  return {
    ...turn,
    stepTotalTokens,
    hasMultiStepOverhead: stepTotalTokens > turn.totalTokens,
    isCompactedSummary: metadata.isCompactedSummary === true && metadata.isCompactionFailed !== true,
  };
}

/**
 * Calculates accurate token metrics for a conversation adhering to the
 * Claude Code / OpenCode / Codex active context window paradigm, and groups
 * costs and token volume by model.
 *
 * @param messages - UI messages array containing assistant turns with ChatMetadata.
 * @param contextWindow - Active model's context window limit (e.g. 131,072 tokens).
 * @returns ConversationTokenMetrics or null when no usage has been recorded yet.
 */
export function calculateTokenMetrics(
  messages: Array<{ role?: string; metadata?: ChatMetadata }> | undefined,
  contextWindow: number = 131072,
): ConversationTokenMetrics | null {
  if (!messages || messages.length === 0) return null;

  let latestUsage: LanguageModelUsage | null = null;
  let isLatestTurnCompacted = false;
  let totalOutputTokens = 0;
  let totalApiTokens = 0;
  let totalCost = 0;
  let turnCount = 0;

  const modelStatsMap = new Map<string, {
    modelLabel: string;
    turnCount: number;
    inputTokens: number;
    outputTokens: number;
    totalTokens: number;
    apiTokens: number;
    cost: number;
  }>();

  for (const m of messages) {
    if (m.role !== 'assistant' || !m.metadata?.usage) continue;

    latestUsage = m.metadata.usage;
    isLatestTurnCompacted = m.metadata.isCompactedSummary === true && m.metadata.isCompactionFailed !== true;
    turnCount += 1;

    const turn = resolveTurnUsage(m.metadata);
    totalOutputTokens += turn.outputTokens;
    totalApiTokens += turn.stepTotalTokens;
    totalCost += turn.cost;

    const existing = modelStatsMap.get(turn.modelId) || {
      modelLabel: turn.modelLabel,
      turnCount: 0,
      inputTokens: 0,
      outputTokens: 0,
      totalTokens: 0,
      apiTokens: 0,
      cost: 0,
    };

    existing.turnCount += 1;
    existing.inputTokens += turn.stepInputTokens;
    existing.outputTokens += turn.stepOutputTokens;
    existing.totalTokens += turn.stepInputTokens + turn.stepOutputTokens;
    existing.apiTokens += turn.stepTotalTokens;
    existing.cost += turn.cost;

    modelStatsMap.set(turn.modelId, existing);
  }

  if (!latestUsage) return null;

  let activeInput = latestUsage.inputTokens ?? 0;
  let activeOutput = latestUsage.outputTokens ?? 0;

  // When the latest assistant message is a context compaction summary, active context
  // resets to the baseline system prompt footprint plus the real summary output tokens,
  // accurately reflecting the trimmed prompt working memory for subsequent turns.
  if (isLatestTurnCompacted) {
    const estimatedSystemBaseline = 1500;
    activeInput = estimatedSystemBaseline;
    activeOutput = latestUsage.outputTokens ?? 0;
  }

  const activeTotal = isLatestTurnCompacted
    ? activeInput + activeOutput
    : latestUsage.totalTokens ?? activeInput + activeOutput;

  if (activeTotal <= 0) return null;

  const safeWindow = Math.max(contextWindow, 1);
  const percentUsed = Math.min(100, (activeTotal / safeWindow) * 100);
  const remainingTokens = Math.max(0, contextWindow - activeTotal);

  const active: ActiveContextUsage = {
    inputTokens: activeInput,
    outputTokens: activeOutput,
    totalTokens: activeTotal,
    percentUsed,
    remainingTokens,
  };

  const session: SessionTokenUsage = {
    totalOutputTokens,
    totalApiTokens,
    turnCount,
  };

  const modelBreakdowns: ModelUsageStats[] = Array.from(modelStatsMap.entries()).map(
    ([id, stats]) => ({
      modelId: id,
      ...stats,
    })
  );

  const modelsUsed = modelBreakdowns.map((m) => m.modelLabel);

  return {
    active,
    session,
    totalCost,
    modelsUsed,
    modelBreakdowns,
  };
}

/**
 * Formats a raw token count into a compact display string (e.g. 842, "1.2k", "3.4M").
 * @param count - Raw token count.
 * @returns Compact token label.
 */
export function formatTokens(count: number): string {
  return count < 1000
    ? String(count)
    : count < 1000000
      ? `${(count / 1000).toFixed(1)}k`
      : `${(count / 1000000).toFixed(2)}M`;
}

/**
 * Formats a context window token limit into a compact display string (e.g. "131k", "1.0M").
 * @param contextWindow - Context window size in tokens.
 * @returns Compact context window label.
 */
export function formatContextWindow(contextWindow: number): string {
  return contextWindow >= 1000000
    ? `${(contextWindow / 1000000).toFixed(1)}M`
    : `${Math.round(contextWindow / 1000)}k`;
}