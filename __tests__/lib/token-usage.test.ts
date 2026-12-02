import { describe, it, expect } from "bun:test";
import {
  calculateTokenCost,
  calculateTokenMetrics,
  getMessageTokenStats,
  formatCost,
  formatTokens,
  formatContextWindow,
  type ChatMetadata,
} from "@/lib/ai/token-usage";

type TestMessage = { role?: string; metadata?: any };
const meta = (value: Record<string, unknown>): ChatMetadata => value as ChatMetadata;

const USAGE = { inputTokens: 1000, outputTokens: 200, totalTokens: 1200 };

describe("calculateTokenCost", () => {
  it("computes input and output costs from the model pricing", () => {
    // gemini-3.5-flash-lite: $0.30 / 1M input, $2.50 / 1M output.
    expect(calculateTokenCost("gemini-3.5-flash-lite", 1_000_000, 0)).toBeCloseTo(0.3);
    expect(calculateTokenCost("gemini-3.5-flash-lite", 0, 1_000_000)).toBeCloseTo(2.5);
  });

  it("uses the default lite pricing for unknown models", () => {
    expect(calculateTokenCost("unknown-model", 1_000_000, 0)).toBeCloseTo(0.3);
  });
});

describe("formatTokens", () => {
  it("renders raw counts below 1k", () => {
    expect(formatTokens(0)).toBe("0");
    expect(formatTokens(999)).toBe("999");
  });

  it("renders k and M suffixes", () => {
    expect(formatTokens(1000)).toBe("1.0k");
    expect(formatTokens(1_234_567)).toBe("1.23M");
  });
});

describe("formatContextWindow", () => {
  it("renders thousands and millions", () => {
    expect(formatContextWindow(131072)).toBe("131k");
    expect(formatContextWindow(1_000_000)).toBe("1.0M");
  });
});

describe("formatCost", () => {
  it("renders zero and negative costs as $0.00", () => {
    expect(formatCost(0)).toBe("$0.00");
    expect(formatCost(-1)).toBe("$0.00");
  });

  it("renders sub-cent costs with four decimals", () => {
    expect(formatCost(0.0014)).toBe("$0.0014");
  });

  it("flags negligible costs", () => {
    expect(formatCost(0.00005)).toBe("<$0.0001");
  });

  it("renders larger costs with three decimals", () => {
    expect(formatCost(0.0123)).toBe("$0.012");
    expect(formatCost(1.5)).toBe("$1.500");
  });
});

describe("calculateTokenMetrics", () => {
  it("returns null for empty or missing histories", () => {
    expect(calculateTokenMetrics([])).toBeNull();
    expect(calculateTokenMetrics(undefined)).toBeNull();
  });

  it("returns null when no assistant turn carries usage", () => {
    const messages: TestMessage[] = [{ role: "user" }];
    expect(calculateTokenMetrics(messages)).toBeNull();
  });

  it("aggregates a single assistant turn into active + session metrics", () => {
    const messages: TestMessage[] = [
      { role: "assistant", metadata: { usage: USAGE, modelId: "gemini-3.5-flash-lite" } },
    ];
    const metrics = calculateTokenMetrics(messages);

    expect(metrics).not.toBeNull();
    expect(metrics!.active.totalTokens).toBe(1200);
    expect(metrics!.active.inputTokens).toBe(1000);
    expect(metrics!.active.outputTokens).toBe(200);
    expect(metrics!.active.remainingTokens).toBe(131072 - 1200);
    expect(metrics!.active.percentUsed).toBeCloseTo((1200 / 131072) * 100);
    expect(metrics!.session.turnCount).toBe(1);
    expect(metrics!.session.totalOutputTokens).toBe(200);
    expect(metrics!.session.totalApiTokens).toBe(1200);
    expect(metrics!.modelsUsed).toEqual(["Gemini 3.5 Flash Lite"]);
    expect(metrics!.modelBreakdowns[0].cost).toBeCloseTo(
      calculateTokenCost("gemini-3.5-flash-lite", 1000, 200),
    );
  });

  it("folds stepTotalUsage into session and cost accounting across turns", () => {
    const messages: TestMessage[] = [
      {
        role: "assistant",
        metadata: {
          usage: { inputTokens: 500, outputTokens: 100, totalTokens: 600 },
          stepTotalUsage: { inputTokens: 2000, outputTokens: 300, totalTokens: 2300 },
          modelId: "gemini-3.5-flash-lite",
        },
      },
      { role: "assistant", metadata: { usage: USAGE, modelId: "gemini-3.5-flash-lite" } },
    ];
    const metrics = calculateTokenMetrics(messages);

    expect(metrics!.session.turnCount).toBe(2);
    expect(metrics!.session.totalOutputTokens).toBe(300);
    expect(metrics!.session.totalApiTokens).toBe(2300 + 1200);
    expect(metrics!.active.totalTokens).toBe(1200);
    expect(metrics!.modelBreakdowns[0].apiTokens).toBe(2300 + 1200);
  });

  it("resets the active context to the system baseline after a compaction summary", () => {
    const messages: TestMessage[] = [
      { role: "assistant", metadata: { usage: USAGE, modelId: "gemini-3.5-flash-lite" } },
      {
        role: "assistant",
        metadata: {
          usage: { inputTokens: 90000, outputTokens: 800, totalTokens: 90800 },
          isCompactedSummary: true,
          modelId: "gemini-3.1-flash-lite",
        },
      },
    ];
    const metrics = calculateTokenMetrics(messages);

    expect(metrics!.active.inputTokens).toBe(1500);
    expect(metrics!.active.outputTokens).toBe(800);
    expect(metrics!.active.totalTokens).toBe(2300);
    // Session totals still account for the full pre-compaction history.
    expect(metrics!.session.turnCount).toBe(2);
  });

  it("respects a custom context window", () => {
    const messages: TestMessage[] = [
      { role: "assistant", metadata: { usage: USAGE, modelId: "gemini-3.5-flash-lite" } },
    ];
    const metrics = calculateTokenMetrics(messages, 10000);

    expect(metrics!.active.remainingTokens).toBe(10000 - 1200);
    expect(metrics!.active.percentUsed).toBe(12);
  });

  it("returns null when the latest turn reports zero total tokens", () => {
    const messages: TestMessage[] = [
      { role: "assistant", metadata: { usage: { inputTokens: 0, outputTokens: 0, totalTokens: 0 } } },
    ];
    expect(calculateTokenMetrics(messages)).toBeNull();
  });

  it("groups breakdowns and labels by model across multiple models", () => {
    const messages: TestMessage[] = [
      {
        role: "assistant",
        metadata: { usage: { inputTokens: 1000, outputTokens: 200, totalTokens: 1200 }, modelId: "gemini-3.5-flash-lite" },
      },
      {
        role: "assistant",
        metadata: { usage: { inputTokens: 500, outputTokens: 100, totalTokens: 600 }, modelId: "gemini-3.1-flash-lite" },
      },
    ];
    const metrics = calculateTokenMetrics(messages);

    expect(metrics!.modelsUsed).toEqual(["Gemini 3.5 Flash Lite", "Gemini 3.1 Flash Lite"]);
    expect(metrics!.modelBreakdowns).toHaveLength(2);
    expect(metrics!.modelBreakdowns[0].modelId).toBe("gemini-3.5-flash-lite");
    expect(metrics!.modelBreakdowns[0].modelLabel).toBe("Gemini 3.5 Flash Lite");
    expect(metrics!.modelBreakdowns[1].turnCount).toBe(1);
  });

  it("clamps percentUsed and remainingTokens when usage exceeds the window", () => {
    const messages: TestMessage[] = [
      {
        role: "assistant",
        metadata: { usage: { inputTokens: 150000, outputTokens: 50000, totalTokens: 200000 } },
      },
    ];
    const metrics = calculateTokenMetrics(messages, 131072);

    expect(metrics!.active.percentUsed).toBe(100);
    expect(metrics!.active.remainingTokens).toBe(0);
  });

  it("falls back to input + output when totalTokens is missing", () => {
    const messages: TestMessage[] = [
      { role: "assistant", metadata: { usage: { inputTokens: 300, outputTokens: 700 } } },
    ];
    const metrics = calculateTokenMetrics(messages);

    expect(metrics!.active.totalTokens).toBe(1000);
  });

  it("treats partial stepTotalUsage fields as the cost basis", () => {
    const messages: TestMessage[] = [
      {
        role: "assistant",
        metadata: {
          usage: { inputTokens: 500, outputTokens: 100, totalTokens: 600 },
          stepTotalUsage: { inputTokens: 2000 },
          modelId: "gemini-3.5-flash-lite",
        },
      },
    ];
    const metrics = calculateTokenMetrics(messages);

    expect(metrics!.modelBreakdowns[0].inputTokens).toBe(2000);
    expect(metrics!.modelBreakdowns[0].outputTokens).toBe(100);
    expect(metrics!.modelBreakdowns[0].cost).toBeCloseTo(
      calculateTokenCost("gemini-3.5-flash-lite", 2000, 100),
    );
  });

  it("accounts the compacted turn in session totals when it carries stepTotalUsage", () => {
    const messages: TestMessage[] = [
      { role: "assistant", metadata: { usage: USAGE, modelId: "gemini-3.5-flash-lite" } },
      {
        role: "assistant",
        metadata: {
          usage: { inputTokens: 90000, outputTokens: 800, totalTokens: 90800 },
          stepTotalUsage: { inputTokens: 120000, outputTokens: 1500, totalTokens: 121500 },
          isCompactedSummary: true,
          modelId: "gemini-3.1-flash-lite",
        },
      },
    ];
    const metrics = calculateTokenMetrics(messages);

    expect(metrics!.session.totalApiTokens).toBe(1200 + 121500);
    expect(metrics!.session.totalOutputTokens).toBe(200 + 800);
    expect(metrics!.modelBreakdowns[1].apiTokens).toBe(121500);
    expect(metrics!.modelBreakdowns[1].outputTokens).toBe(1500);
    expect(metrics!.modelBreakdowns[1].modelLabel).toBe("Gemini 3.1 Flash Lite");
  });
});

describe("getMessageTokenStats", () => {
  it("returns null when metadata or usage is missing or zero", () => {
    expect(getMessageTokenStats(undefined)).toBeNull();
    expect(getMessageTokenStats({})).toBeNull();
    expect(
      getMessageTokenStats(meta({ usage: { inputTokens: 0, outputTokens: 0, totalTokens: 0 } })),
    ).toBeNull();
  });

  it("extracts single-step turn usage, model label, and cost", () => {
    const stats = getMessageTokenStats(
      meta({
        usage: USAGE,
        modelId: "gemini-3.5-flash-lite",
      }),
    );

    expect(stats).toEqual({
      modelId: "gemini-3.5-flash-lite",
      modelLabel: "Gemini 3.5 Flash Lite",
      inputTokens: 1000,
      outputTokens: 200,
      totalTokens: 1200,
      stepInputTokens: 1000,
      stepOutputTokens: 200,
      stepTotalTokens: 1200,
      hasMultiStepOverhead: false,
      cost: calculateTokenCost("gemini-3.5-flash-lite", 1000, 200),
      isCompactedSummary: false,
    });
  });

  it("captures multi-step overhead and bills cost on stepTotalUsage", () => {
    const stats = getMessageTokenStats(
      meta({
        usage: { inputTokens: 500, outputTokens: 100, totalTokens: 600 },
        stepTotalUsage: { inputTokens: 2000, outputTokens: 300, totalTokens: 2300 },
        modelId: "gemini-3.1-flash-lite",
      }),
    );

    expect(stats).not.toBeNull();
    expect(stats!.totalTokens).toBe(600);
    expect(stats!.stepInputTokens).toBe(2000);
    expect(stats!.stepOutputTokens).toBe(300);
    expect(stats!.stepTotalTokens).toBe(2300);
    expect(stats!.hasMultiStepOverhead).toBe(true);
    expect(stats!.cost).toBeCloseTo(
      calculateTokenCost("gemini-3.1-flash-lite", 2000, 300),
    );
  });

  it("computes stepTotalTokens from partial stepTotalUsage when totalTokens is omitted", () => {
    const stats = getMessageTokenStats(
      meta({
        usage: { inputTokens: 500, outputTokens: 100, totalTokens: 600 },
        stepTotalUsage: { inputTokens: 2000 },
        modelId: "gemini-3.5-flash-lite",
      }),
    );

    expect(stats!.stepTotalTokens).toBe(2100);
    expect(stats!.hasMultiStepOverhead).toBe(true);
  });

  it("falls back to default model id and preserves unknown model labels", () => {
    const defaultStats = getMessageTokenStats(meta({ usage: USAGE }));
    expect(defaultStats!.modelId).toBe("gemini-3.5-flash-lite");
    expect(defaultStats!.modelLabel).toBe("Gemini 3.5 Flash Lite");

    const customStats = getMessageTokenStats(
      meta({
        usage: USAGE,
        modelId: "custom/experimental-model",
      }),
    );
    expect(customStats!.modelLabel).toBe("custom/experimental-model");
  });

  it("flags successful compaction summaries and ignores failed ones", () => {
    const compacted = getMessageTokenStats(
      meta({
        usage: USAGE,
        isCompactedSummary: true,
      }),
    );
    expect(compacted!.isCompactedSummary).toBe(true);

    const failedCompaction = getMessageTokenStats(
      meta({
        usage: USAGE,
        isCompactedSummary: true,
        isCompactionFailed: true,
      }),
    );
    expect(failedCompaction!.isCompactedSummary).toBe(false);
  });
});