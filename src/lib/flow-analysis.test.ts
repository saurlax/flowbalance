import { describe, expect, it } from "vitest";
import {
  analyzeScenario,
  createCalibration,
  segmentsIntersect,
} from "./flow-analysis";
import { demoEntities, demoScenarios, standardEdition } from "./seed";

describe("deterministic flow engine", () => {
  it("calibrates drawing geometry and validates intersections", () => {
    const calibration = createCalibration({ x: 0, y: 0 }, { x: 100, y: 0 }, 20);
    expect(calibration.metersPerPixel).toBe(0.2);
    expect(
      segmentsIntersect(
        { x: 0, y: 0 },
        { x: 10, y: 10 },
        { x: 0, y: 10 },
        { x: 10, y: 0 },
      ),
    ).toBe(true);
  });
  it("produces stable traceable results from the same frozen input", () => {
    const calibration = {
      pixelDistance: 100,
      realDistanceMeters: 20,
      metersPerPixel: 0.2,
      northDegrees: 0,
      calibratedAt: "2026-08-24",
    };
    const input = {
      entities: demoEntities,
      calibration,
      scenario: demoScenarios[0],
      standardRules: standardEdition.rules,
    };
    const first = analyzeScenario(input),
      second = analyzeScenario(input);
    expect(second).toEqual(first);
    expect(first.metrics.averageDistance).toBeGreaterThan(0);
    expect(first.routes).toHaveLength(demoScenarios[0].demands.length);
    expect(
      first.checks.some((c) => c.ruleId === "site-ped-vehicle-separation"),
    ).toBe(true);
  });
  it("reports unreachable demand instead of inventing a route", () => {
    const calibration = {
      pixelDistance: 100,
      realDistanceMeters: 20,
      metersPerPixel: 0.2,
      northDegrees: 0,
      calibratedAt: "2026-08-24",
    };
    const scenario = structuredClone(demoScenarios[0]);
    scenario.demands = [
      {
        ...scenario.demands[0],
        role: "vehicles",
        origin: { x: -900, y: -900 },
        destination: { x: -800, y: -800 },
      },
    ];
    const result = analyzeScenario({
      entities: demoEntities.filter((e) => e.kind !== "route"),
      calibration,
      scenario,
      standardRules: standardEdition.rules,
    });
    expect(result.metrics.unreachableTrips).toBe(scenario.demands[0].trips);
    expect(result.routes[0].reachable).toBe(false);
  });
});
