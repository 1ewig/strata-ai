import {
  formatContextWindow,
  formatCost,
  type ConversationTokenMetrics,
} from '@/lib/ai/token-usage';

/** Token and cost figures rendered inside the token usage popover or sheet. */
export interface TokenUsageDetailsProps {
  pct: number;
  isNearLimit: boolean;
  contextWindow: number;
  inputTokens: number;
  outputTokens: number;
  totalApiUsage: number;
  totalCost: number;
  modelBreakdowns: ConversationTokenMetrics['modelBreakdowns'];
}

/**
 * Presentational token usage body: cost header, context bar, key metrics, and
 * per-model cost breakdown. Shared by the desktop popover and the mobile sheet.
 */
export default function TokenUsageDetails({
  pct,
  isNearLimit,
  contextWindow,
  inputTokens,
  outputTokens,
  totalApiUsage,
  totalCost,
  modelBreakdowns = [],
}: TokenUsageDetailsProps) {
  return (
    <div className="space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between pb-2 border-b border-edge-default">
        <span className="font-semibold text-text-primary">Token Usage</span>
        <span className="font-bold text-primary">{formatCost(totalCost)}</span>
      </div>

      {/* Visual Context Usage Bar */}
      <div className="space-y-1">
        <div className="flex items-center justify-between text-micro text-text-muted">
          <span>Context Limit</span>
          <span className={isNearLimit ? 'text-warning font-semibold' : ''}>
            {pct}% ({formatContextWindow(contextWindow)})
          </span>
        </div>
        <div className="w-full bg-surface-elevated rounded-full h-1.5 overflow-hidden">
          <div
            className={`h-full transition-all duration-300 ${
              isNearLimit ? 'bg-warning' : 'bg-primary'
            }`}
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {/* Key Metrics List */}
      <div className="space-y-1.5 font-mono text-micro">
        <div className="flex justify-between">
          <span className="text-text-muted font-sans">Input / Output</span>
          <span>
            {inputTokens.toLocaleString()} / {outputTokens.toLocaleString()}
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-text-muted font-sans">Total Session Tokens</span>
          <span className="font-bold text-text-primary">{totalApiUsage.toLocaleString()}</span>
        </div>
      </div>

      {/* Cost Breakdown */}
      {modelBreakdowns.length > 0 && (
        <div className="pt-2 border-t border-edge-default space-y-1.5">
          <span className="text-micro font-semibold uppercase text-text-muted tracking-wider block">
            Cost Breakdown
          </span>
          <div className="space-y-1">
            {modelBreakdowns.map((m) => (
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
  );
}
