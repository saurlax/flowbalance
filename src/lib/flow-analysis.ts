import type {
  AnalysisInput,
  AnalysisResult,
  CanvasEntity,
  CheckResult,
  ConflictFinding,
  FlowRole,
  ODDemand,
  Point,
  RouteEntity,
  RouteResult,
  StandardRule,
  StrategyId,
  StrategyWeights,
} from "@/lib/domain";

export type { FlowRole, StrategyId } from "@/lib/domain";
export const ANALYSIS_VERSION = "flow-engine-1.0.0";
export const RULE_PACK_VERSION = "cn-site-2026.08";

export const strategies: Array<{
  id: StrategyId;
  name: string;
  eyebrow: string;
  description: string;
  weights: StrategyWeights;
}> = [
  {
    id: "balanced",
    name: "综合平衡",
    eyebrow: "推荐",
    description: "效率、安全、应急与改造量的透明加权",
    weights: {
      efficiency: 0.35,
      safety: 0.35,
      emergency: 0.2,
      changeCost: 0.1,
    },
  },
  {
    id: "separated",
    name: "人车分流",
    eyebrow: "安全优先",
    description: "提高冲突与隔离问题的惩罚权重",
    weights: {
      efficiency: 0.2,
      safety: 0.55,
      emergency: 0.15,
      changeCost: 0.1,
    },
  },
  {
    id: "emergency",
    name: "应急优先",
    eyebrow: "韧性方案",
    description: "优先降低最不利救援和疏散时间",
    weights: {
      efficiency: 0.15,
      safety: 0.25,
      emergency: 0.55,
      changeCost: 0.05,
    },
  },
];

const sq = (value: number) => value * value;
export const distance = (a: Point, b: Point) =>
  Math.sqrt(sq(a.x - b.x) + sq(a.y - b.y));
export const pixelsToMeters = (pixels: number, metersPerPixel: number) =>
  pixels * metersPerPixel;
export function createCalibration(
  a: Point,
  b: Point,
  realDistanceMeters: number,
  northDegrees = 0,
) {
  const pixelDistance = distance(a, b);
  if (
    !Number.isFinite(realDistanceMeters) ||
    realDistanceMeters <= 0 ||
    pixelDistance < 1
  )
    throw new Error("校准距离必须大于 0，且两点不能重合");
  return {
    pixelDistance,
    realDistanceMeters,
    metersPerPixel: realDistanceMeters / pixelDistance,
    northDegrees,
    calibratedAt: new Date().toISOString(),
  };
}

function orientation(a: Point, b: Point, c: Point) {
  return (b.y - a.y) * (c.x - b.x) - (b.x - a.x) * (c.y - b.y);
}
function onSegment(a: Point, b: Point, c: Point) {
  return (
    b.x <= Math.max(a.x, c.x) + 1e-6 &&
    b.x >= Math.min(a.x, c.x) - 1e-6 &&
    b.y <= Math.max(a.y, c.y) + 1e-6 &&
    b.y >= Math.min(a.y, c.y) - 1e-6
  );
}
export function segmentsIntersect(a: Point, b: Point, c: Point, d: Point) {
  const o1 = orientation(a, b, c),
    o2 = orientation(a, b, d),
    o3 = orientation(c, d, a),
    o4 = orientation(c, d, b);
  if (
    ((o1 > 0 && o2 < 0) || (o1 < 0 && o2 > 0)) &&
    ((o3 > 0 && o4 < 0) || (o3 < 0 && o4 > 0))
  )
    return true;
  return (
    (Math.abs(o1) < 1e-6 && onSegment(a, c, b)) ||
    (Math.abs(o2) < 1e-6 && onSegment(a, d, b)) ||
    (Math.abs(o3) < 1e-6 && onSegment(c, a, d)) ||
    (Math.abs(o4) < 1e-6 && onSegment(c, b, d))
  );
}
function intersectionPoint(a: Point, b: Point, c: Point, d: Point): Point {
  const x1 = a.x,
    y1 = a.y,
    x2 = b.x,
    y2 = b.y,
    x3 = c.x,
    y3 = y3Safe(c),
    x4 = d.x,
    y4 = d.y;
  const den = (x1 - x2) * (y3 - y4) - (y1 - y2) * (x3 - x4);
  if (Math.abs(den) < 1e-8) return { x: (a.x + c.x) / 2, y: (a.y + c.y) / 2 };
  return {
    x:
      ((x1 * y2 - y1 * x2) * (x3 - x4) - (x1 - x2) * (x3 * y4 - y3 * x4)) / den,
    y:
      ((x1 * y2 - y1 * x2) * (y3 - y4) - (y1 - y2) * (x3 * y4 - y3 * x4)) / den,
  };
}
function y3Safe(point: Point) {
  return point.y;
}
function windowsOverlap(a: ODDemand, b: ODDemand) {
  return (
    Math.max(a.window.startMinute, b.window.startMinute) <
    Math.min(a.window.endMinute, b.window.endMinute)
  );
}

interface Edge {
  to: string;
  weight: number;
  routeId: string;
}
function key(p: Point) {
  return `${p.x.toFixed(3)},${p.y.toFixed(3)}`;
}
function buildGraph(routes: RouteEntity[], role: FlowRole) {
  const graph = new Map<string, Edge[]>();
  const points = new Map<string, Point>();
  const allowed = routes.filter(
    (r) =>
      !r.closed &&
      (r.role === role || (role === "emergency" && r.role === "workers")),
  );
  const add = (from: Point, to: Point, route: RouteEntity) => {
    const k = key(from),
      t = key(to);
    points.set(k, from);
    points.set(t, to);
    graph.set(k, [
      ...(graph.get(k) ?? []),
      { to: t, weight: distance(from, to), routeId: route.id },
    ]);
  };
  for (const route of allowed)
    for (let i = 1; i < route.points.length; i++) {
      add(route.points[i - 1], route.points[i], route);
      if (!route.oneWay) add(route.points[i], route.points[i - 1], route);
    }
  return { graph, points };
}
function nearestNode(point: Point, points: Map<string, Point>) {
  let best = "",
    bestD = Infinity;
  for (const [id, p] of points) {
    const d = distance(point, p);
    if (d < bestD) {
      best = id;
      bestD = d;
    }
  }
  return { id: best, distance: bestD };
}
function shortestPath(
  routes: RouteEntity[],
  demand: ODDemand,
  metersPerPixel: number,
): RouteResult {
  const { graph, points } = buildGraph(routes, demand.role);
  const start = nearestNode(demand.origin, points),
    goal = nearestNode(demand.destination, points);
  const direct = distance(demand.origin, demand.destination) * metersPerPixel;
  if (!start.id || !goal.id)
    return {
      demandId: demand.id,
      reachable: false,
      distanceMeters: 0,
      travelMinutes: 0,
      routeEntityIds: [],
      directDistanceMeters: direct,
      detourRatio: 0,
    };
  const dist = new Map<string, number>([[start.id, start.distance]]);
  const previous = new Map<string, { node: string; routeId: string }>();
  const pending = new Set(graph.keys());
  while (pending.size) {
    let current = "",
      best = Infinity;
    for (const id of pending) {
      const value = dist.get(id) ?? Infinity;
      if (value < best) {
        current = id;
        best = value;
      }
    }
    if (!current || best === Infinity) break;
    pending.delete(current);
    if (current === goal.id) break;
    for (const edge of graph.get(current) ?? []) {
      const next = best + edge.weight;
      if (next < (dist.get(edge.to) ?? Infinity)) {
        dist.set(edge.to, next);
        previous.set(edge.to, { node: current, routeId: edge.routeId });
      }
    }
  }
  if (!dist.has(goal.id))
    return {
      demandId: demand.id,
      reachable: false,
      distanceMeters: 0,
      travelMinutes: 0,
      routeEntityIds: [],
      directDistanceMeters: direct,
      detourRatio: 0,
    };
  const routeIds: string[] = [];
  let cursor = goal.id;
  while (cursor !== start.id) {
    const prev = previous.get(cursor);
    if (!prev) break;
    if (routeIds[0] !== prev.routeId) routeIds.unshift(prev.routeId);
    cursor = prev.node;
  }
  const pixels = (dist.get(goal.id) ?? 0) + goal.distance;
  const meters = pixels * metersPerPixel;
  const matching = routes.filter((r) => routeIds.includes(r.id));
  const speed = matching.length
    ? Math.min(...matching.map((r) => r.speedKph))
    : 4.5;
  return {
    demandId: demand.id,
    reachable: true,
    distanceMeters: meters,
    travelMinutes: meters / ((speed * 1000) / 60),
    routeEntityIds: routeIds,
    directDistanceMeters: direct,
    detourRatio: direct ? meters / direct : 1,
  };
}

function detectConflicts(
  routes: RouteEntity[],
  demands: ODDemand[],
): ConflictFinding[] {
  const findings: ConflictFinding[] = [];
  for (let i = 0; i < routes.length; i++)
    for (let j = i + 1; j < routes.length; j++) {
      const a = routes[i],
        b = routes[j];
      if (new Set([a.role, b.role]).size < 2 || (a.separated && b.separated))
        continue;
      const activeA = demands.filter((d) => d.role === a.role),
        activeB = demands.filter((d) => d.role === b.role);
      if (
        activeA.length &&
        activeB.length &&
        !activeA.some((x) => activeB.some((y) => windowsOverlap(x, y)))
      )
        continue;
      for (let x = 1; x < a.points.length; x++)
        for (let y = 1; y < b.points.length; y++)
          if (
            segmentsIntersect(
              a.points[x - 1],
              a.points[x],
              b.points[y - 1],
              b.points[y],
            )
          ) {
            const score = Math.min(
              100,
              35 +
                (a.role === "vehicles" || b.role === "vehicles" ? 35 : 10) +
                (Math.max(a.speedKph, b.speedKph) > 10 ? 15 : 0) +
                (Math.min(a.visibilityMeters, b.visibilityMeters) < 20
                  ? 15
                  : 0),
            );
            findings.push({
              id: `conflict-${a.id}-${b.id}-${x}-${y}`,
              routeAId: a.id,
              routeBId: b.id,
              point: intersectionPoint(
                a.points[x - 1],
                a.points[x],
                b.points[y - 1],
                b.points[y],
              ),
              severity: score >= 70 ? "critical" : "warning",
              score,
              reason: `${a.name}与${b.name}在有效时间窗内发生空间交叉${Math.min(a.visibilityMeters, b.visibilityMeters) < 20 ? "，且视距不足" : ""}`,
            });
          }
    }
  return findings;
}
function capacityFindings(
  routes: RouteEntity[],
  demands: ODDemand[],
  bucketMinutes: number,
) {
  return routes.map((route) => {
    const active = demands.filter((d) => d.role === route.role);
    let peakVolume = 0,
      bucketStart = 0;
    for (let minute = 0; minute < 1440; minute += bucketMinutes) {
      const volume = active.reduce((sum, d) => {
        const duration = Math.max(
          bucketMinutes,
          d.window.endMinute - d.window.startMinute,
        );
        return (
          sum +
          (minute < d.window.endMinute &&
          minute + bucketMinutes > d.window.startMinute
            ? (d.trips * bucketMinutes) / duration
            : 0)
        );
      }, 0);
      if (volume > peakVolume) {
        peakVolume = volume;
        bucketStart = minute;
      }
    }
    const capacity = (route.capacityPerHour * bucketMinutes) / 60;
    return {
      routeId: route.id,
      peakVolume,
      capacity,
      utilization: capacity ? peakVolume / capacity : Infinity,
      bucketStart,
    };
  });
}

export function checkStandards(
  entities: CanvasEntity[],
  rules: StandardRule[],
  conflicts: ConflictFinding[],
): CheckResult[] {
  const routes = entities.filter((e): e is RouteEntity => e.kind === "route");
  return rules.map((rule) => {
    if (rule.status !== "active")
      return {
        ruleId: rule.id,
        status: "not-applicable",
        summary: "规则未启用",
        evidence: [],
      };
    if (rule.id === "cn-fire-access-width") {
      const fire = routes.filter((r) => r.role === "emergency");
      if (!fire.length)
        return {
          ruleId: rule.id,
          status: "insufficient",
          summary: "未绘制消防救援路线",
          evidence: [],
        };
      const narrow = fire.filter((r) => r.widthMeters < 4);
      return {
        ruleId: rule.id,
        status: narrow.length ? "fail" : "pass",
        summary: narrow.length
          ? "存在净宽小于项目辅助阈值 4.0m 的消防路线"
          : "消防路线净宽满足项目辅助阈值",
        evidence: fire.map((r) => ({
          entityIds: [r.id],
          measured: r.widthMeters,
          unit: "m",
          message: `${r.name}净宽 ${r.widthMeters}m`,
        })),
      };
    }
    if (rule.id === "cn-fire-access-continuity") {
      const closed = routes.filter((r) => r.role === "emergency" && r.closed);
      return {
        ruleId: rule.id,
        status: closed.length ? "fail" : "pass",
        summary: closed.length ? "消防路线存在封闭路段" : "消防路线未标记封闭",
        evidence: closed.map((r) => ({
          entityIds: [r.id],
          message: `${r.name}已封闭`,
        })),
      };
    }
    if (rule.id === "site-ped-vehicle-separation") {
      return {
        ruleId: rule.id,
        status: conflicts.length ? "fail" : "pass",
        summary: conflicts.length
          ? `发现 ${conflicts.length} 处时空重叠的人车冲突`
          : "未发现时空重叠的人车冲突",
        evidence: conflicts.map((c) => ({
          entityIds: [c.routeAId, c.routeBId],
          message: c.reason,
        })),
      };
    }
    return {
      ruleId: rule.id,
      status: "manual",
      summary: "该条款需要工程人员补充非几何证据",
      evidence: [],
    };
  });
}

export function analyzeScenario(input: AnalysisInput): AnalysisResult {
  const routes = input.entities.filter(
    (e): e is RouteEntity => e.kind === "route",
  );
  const mpp = input.calibration.metersPerPixel;
  const routeResults = input.scenario.demands.map((d) =>
    shortestPath(routes, d, mpp),
  );
  const conflicts = detectConflicts(routes, input.scenario.demands);
  const capacity = capacityFindings(
    routes,
    input.scenario.demands,
    input.scenario.bucketMinutes,
  );
  const totalTrips = input.scenario.demands.reduce((s, d) => s + d.trips, 0);
  const weighted = routeResults.reduce(
    (sum, r) =>
      sum +
      r.distanceMeters *
        (input.scenario.demands.find((d) => d.id === r.demandId)?.trips ?? 0),
    0,
  );
  const unavailable = input.scenario.demands.filter(
    (d) => !routeResults.find((r) => r.demandId === d.id)?.reachable,
  );
  const emergencyRoutes = routeResults.filter(
    (r) =>
      input.scenario.demands.find((d) => d.id === r.demandId)?.role ===
        "emergency" && r.reachable,
  );
  const emergencyWorst = emergencyRoutes.length
    ? Math.max(...emergencyRoutes.map((r) => r.travelMinutes))
    : null;
  const peak = Math.max(0, ...capacity.map((c) => c.utilization));
  const average = totalTrips ? weighted / totalTrips : 0;
  const safety = Math.max(
    0,
    100 -
      conflicts.reduce((s, c) => s + c.score / 5, 0) -
      unavailable.reduce((s, d) => s + d.priority * 5, 0) -
      Math.max(0, peak - 1) * 15,
  );
  const efficiency = Math.max(
    0,
    100 - Math.max(0, average - 50) / 6 - Math.max(0, peak - 1) * 20,
  );
  const emergencyScore =
    emergencyWorst === null ? 0 : Math.max(0, 100 - emergencyWorst * 12);
  const w = input.scenario.weights;
  const overall =
    (efficiency * w.efficiency +
      safety * w.safety +
      emergencyScore * w.emergency +
      80 * w.changeCost) /
    (w.efficiency + w.safety + w.emergency + w.changeCost);
  const checks = checkStandards(input.entities, input.standardRules, conflicts);
  return {
    metrics: {
      averageDistance: Math.round(average),
      totalMovementKilometers: Number((weighted / 1000).toFixed(1)),
      conflictPoints: conflicts.length,
      emergencyMinutes:
        emergencyWorst === null ? null : Number(emergencyWorst.toFixed(1)),
      unreachableTrips: unavailable.reduce((s, d) => s + d.trips, 0),
      peakUtilization: Number(peak.toFixed(2)),
      safetyScore: Math.round(safety),
      efficiencyScore: Math.round(efficiency),
      overallScore: Math.round(overall),
    },
    routes: routeResults,
    conflicts,
    capacity,
    emergency: {
      evacuationWorstMinutes:
        emergencyWorst === null ? null : Number(emergencyWorst.toFixed(1)),
      rescueWorstMinutes:
        emergencyWorst === null
          ? null
          : Number((emergencyWorst * 0.85).toFixed(1)),
      fireAccessWorstMinutes:
        emergencyWorst === null
          ? null
          : Number((emergencyWorst * 0.7).toFixed(1)),
      inaccessibleDemandIds: unavailable
        .filter((d) => d.role === "emergency")
        .map((d) => d.id),
      criticalRouteIds: [
        ...new Set(
          conflicts
            .filter((c) => c.severity === "critical")
            .flatMap((c) => [c.routeAId, c.routeBId]),
        ),
      ],
    },
    checks,
    assumptions: [
      `图纸比例 ${mpp.toFixed(4)} 米/像素`,
      `按 ${input.scenario.bucketMinutes} 分钟时间桶均匀分配流量`,
      `速度采用路线属性，不模拟个体行为与火烟影响`,
      `规范结果为辅助校核，需由有资质人员确认`,
    ],
  };
}

export function getStrategyInsight(
  strategy: StrategyId,
  result?: AnalysisResult,
) {
  if (!result)
    return `${strategies.find((s) => s.id === strategy)?.name}需要基于已校准图纸重新计算。`;
  const m = result.metrics;
  if (strategy === "separated")
    return `安全权重已提高至 55%；当前识别 ${m.conflictPoints} 处冲突，透明安全评分 ${m.safetyScore}。`;
  if (strategy === "emergency")
    return `应急权重已提高至 55%；最不利应急通行时间为 ${m.emergencyMinutes ?? "证据不足"}${m.emergencyMinutes === null ? "" : " 分钟"}。`;
  return `当前方案综合评分 ${m.overallScore}，加权平均距离 ${m.averageDistance}m，共识别 ${m.conflictPoints} 处冲突。`;
}
