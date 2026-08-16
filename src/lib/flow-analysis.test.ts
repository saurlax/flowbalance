import { describe, expect, it } from "vitest";
import { analyzeStrategy, getStrategyInsight } from "./flow-analysis";

describe("flow analysis", () => {
  it("returns a defensive copy of metrics", () => {
    const first = analyzeStrategy("balanced");
    first.conflictPoints = 99;

    expect(analyzeStrategy("balanced").conflictPoints).toBe(6);
  });

  it("prioritizes fewer conflicts for separated flows", () => {
    const balanced = analyzeStrategy("balanced");
    const separated = analyzeStrategy("separated");

    expect(separated.conflictPoints).toBeLessThan(balanced.conflictPoints);
    expect(separated.safetyScore).toBeGreaterThan(balanced.safetyScore);
  });

  it("explains the selected strategy with traceable values", () => {
    expect(getStrategyInsight("emergency")).toContain("2.6 分钟");
  });
});
