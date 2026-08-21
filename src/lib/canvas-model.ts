import type { FlowRole, StrategyId } from "@/lib/flow-analysis";

export type CanvasTool = "select" | "pan" | "zone" | "route" | "annotation";

export interface CanvasZone {
  id: string;
  type: "zone";
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface CanvasRoute {
  id: string;
  type: "route";
  name: string;
  role: FlowRole;
  points: number[];
}

export interface CanvasFinding {
  id: string;
  type: "finding";
  name: string;
  x: number;
  y: number;
  severity: "warning" | "critical";
  status: "open" | "confirmed";
}

export type CanvasEntity = CanvasZone | CanvasRoute | CanvasFinding;

export interface CanvasSnapshot {
  projectId: string;
  drawingVersion: string;
  strategy: StrategyId;
  selectedEntity: CanvasEntity | null;
  entities: CanvasEntity[];
}

export const initialZones: CanvasZone[] = [
  { id: "zone-living", type: "zone", name: "生活区", x: 120, y: 105, width: 180, height: 110 },
  { id: "zone-material", type: "zone", name: "材料堆场", x: 535, y: 105, width: 170, height: 105 },
  { id: "zone-office", type: "zone", name: "项目办公区", x: 115, y: 320, width: 190, height: 90 },
  { id: "zone-processing", type: "zone", name: "加工区", x: 525, y: 315, width: 185, height: 95 },
  { id: "zone-core", type: "zone", name: "核心作业区", x: 340, y: 195, width: 155, height: 150 },
];

export function createRoutes(strategy: StrategyId): CanvasRoute[] {
  return [
    { id: "route-workers", type: "route", role: "workers", name: "施工人员主路线", points: strategy === "separated" ? [70,270,175,235,260,205,380,255,475,310,600,365] : [70,270,175,270,260,205,380,255,475,310,600,365] },
    { id: "route-vehicles", type: "route", role: "vehicles", name: "物料车辆路线", points: strategy === "separated" ? [760,270,680,305,640,215,575,190,525,270,600,365] : [760,270,660,250,610,190,565,225,520,285,600,365] },
    { id: "route-managers", type: "route", role: "managers", name: "管理巡检路线", points: [70,270,145,305,170,360,230,365,330,335,385,295] },
    { id: "route-emergency", type: "route", role: "emergency", name: "应急救援路线", points: strategy === "emergency" ? [600,365,530,320,485,220,415,65] : [600,365,515,335,455,275,415,65] },
  ];
}

export const initialFindings: CanvasFinding[] = [
  { id: "finding-crossing-east", type: "finding", name: "东侧人车交叉", x: 535, y: 275, severity: "critical", status: "open" },
];

