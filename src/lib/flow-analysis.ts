export type StrategyId = "balanced" | "separated" | "emergency";

export type FlowRole = "workers" | "vehicles" | "managers" | "emergency";

export interface FlowMetrics {
  averageDistance: number;
  conflictPoints: number;
  emergencyMinutes: number;
  annualHoursSaved: number;
  safetyScore: number;
}

export const strategies: Array<{
  id: StrategyId;
  name: string;
  eyebrow: string;
  description: string;
}> = [
  {
    id: "balanced",
    name: "综合平衡",
    eyebrow: "推荐",
    description: "兼顾通行效率、安全与改造成本",
  },
  {
    id: "separated",
    name: "人车分流",
    eyebrow: "安全优先",
    description: "减少交叉冲突，适合高峰施工场景",
  },
  {
    id: "emergency",
    name: "应急优先",
    eyebrow: "韧性方案",
    description: "压缩事故点至应急出口的到达时间",
  },
];

const profiles: Record<StrategyId, FlowMetrics> = {
  balanced: {
    averageDistance: 286,
    conflictPoints: 6,
    emergencyMinutes: 3.8,
    annualHoursSaved: 1260,
    safetyScore: 86,
  },
  separated: {
    averageDistance: 304,
    conflictPoints: 3,
    emergencyMinutes: 4.1,
    annualHoursSaved: 1080,
    safetyScore: 94,
  },
  emergency: {
    averageDistance: 319,
    conflictPoints: 5,
    emergencyMinutes: 2.6,
    annualHoursSaved: 910,
    safetyScore: 91,
  },
};

export function analyzeStrategy(strategy: StrategyId): FlowMetrics {
  return { ...profiles[strategy] };
}

export function getStrategyInsight(strategy: StrategyId): string {
  const metrics = profiles[strategy];

  if (strategy === "separated") {
    return `将东侧入口调整为物料专用后，预计人车冲突点降至 ${metrics.conflictPoints} 处，安全评分提升至 ${metrics.safetyScore}。`;
  }

  if (strategy === "emergency") {
    return `打通北侧应急通道后，最不利点到场外出口预计缩短至 ${metrics.emergencyMinutes} 分钟。`;
  }

  return `当前方案在效率、安全与改造成本之间最均衡，预计每年节省 ${metrics.annualHoursSaved.toLocaleString("zh-CN")} 工时。`;
}
