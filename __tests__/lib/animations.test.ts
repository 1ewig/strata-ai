import { describe, it, expect } from "bun:test";
import {
  WORK_GROUP_STAGGER_CAP_S,
  WORK_GROUP_STAGGER_STEP_S,
  getWorkGroupStaggerDelay,
  toolEntranceVariants,
} from "@/constants/animations";

describe("getWorkGroupStaggerDelay", () => {
  it("returns zero for the first item and negative indices", () => {
    expect(getWorkGroupStaggerDelay(0)).toBe(0);
    expect(getWorkGroupStaggerDelay(-1)).toBe(0);
  });

  it("increments linearly by the stagger step for early items", () => {
    expect(getWorkGroupStaggerDelay(1)).toBeCloseTo(WORK_GROUP_STAGGER_STEP_S, 6);
    expect(getWorkGroupStaggerDelay(2)).toBeCloseTo(WORK_GROUP_STAGGER_STEP_S * 2, 6);
  });

  it("caps the delay for large work groups", () => {
    expect(getWorkGroupStaggerDelay(100)).toBe(WORK_GROUP_STAGGER_CAP_S);
  });
});

describe("toolEntranceVariants", () => {
  it("applies the custom delay when provided and defaults to zero", () => {
    const visible = toolEntranceVariants.visible as (custom?: number) => {
      opacity: number;
      filter: string;
      transition: { delay: number };
    };

    expect(visible().transition.delay).toBe(0);
    expect(visible(0.09).transition.delay).toBe(0.09);
  });
});
