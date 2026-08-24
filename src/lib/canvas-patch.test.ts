import { describe, expect, it } from "vitest";
import { applyCanvasPatch, validatePatch } from "./canvas-patch";
import { demoEntities } from "./seed";

describe("canvas patch", () => {
  it("previews changes without mutating the frozen source", () => {
    const original = structuredClone(demoEntities);
    const patch = {
      id: "p1",
      title: "分隔人员路线",
      rationale: "降低冲突",
      evidence: ["conflict-1"],
      operations: [
        {
          type: "update-property" as const,
          entityId: "route-workers",
          key: "separated",
          value: true,
        },
      ],
    };
    const next = applyCanvasPatch(original, patch);
    const nextRoute = next.find((e) => e.id === "route-workers");
    const originalRoute = original.find((e) => e.id === "route-workers");
    expect(nextRoute?.kind === "route" && nextRoute.separated).toBe(true);
    expect(originalRoute?.kind === "route" && originalRoute.separated).toBe(
      false,
    );
  });
  it("rejects unknown entities and properties", () => {
    expect(
      validatePatch(
        {
          id: "p",
          title: "x",
          rationale: "y",
          evidence: [],
          operations: [
            {
              type: "update-property",
              entityId: "missing",
              key: "secret",
              value: 1,
            },
          ],
        },
        demoEntities,
      ),
    ).toHaveLength(2);
  });
});
