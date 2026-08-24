export type StrategyId = "balanced" | "separated" | "emergency";
export type FlowRole = "workers" | "vehicles" | "managers" | "emergency";
export type EntityKind =
  | "boundary"
  | "obstacle"
  | "facility"
  | "gate"
  | "route"
  | "control"
  | "finding"
  | "annotation";
export type GateKind =
  "pedestrian" | "vehicle" | "emergency" | "assembly" | "loading" | "workpoint";

export interface Point {
  x: number;
  y: number;
}
export interface TimeWindow {
  startMinute: number;
  endMinute: number;
}
export interface DrawingCalibration {
  pixelDistance: number;
  realDistanceMeters: number;
  metersPerPixel: number;
  northDegrees: number;
  calibratedAt: string;
}

export interface BaseEntity {
  id: string;
  kind: EntityKind;
  name: string;
  locked?: boolean;
  hidden?: boolean;
}
export interface PolygonEntity extends BaseEntity {
  kind: "boundary" | "obstacle" | "facility";
  points: Point[];
  facilityType?: string;
}
export interface GateEntity extends BaseEntity {
  kind: "gate";
  gateKind: GateKind;
  point: Point;
}
export interface RouteEntity extends BaseEntity {
  kind: "route";
  role: FlowRole;
  points: Point[];
  widthMeters: number;
  speedKph: number;
  capacityPerHour: number;
  oneWay: boolean;
  separated: boolean;
  visibilityMeters: number;
  closed?: boolean;
}
export interface ControlEntity extends BaseEntity {
  kind: "control";
  point: Point;
  controlType: "crossing" | "barrier" | "marshal" | "speed-limit";
}
export interface FindingEntity extends BaseEntity {
  kind: "finding";
  point: Point;
  severity: "info" | "warning" | "critical";
  status: "open" | "confirmed" | "resolved";
  evidence?: string[];
}
export interface AnnotationEntity extends BaseEntity {
  kind: "annotation";
  point: Point;
  text: string;
}
export type CanvasEntity =
  | PolygonEntity
  | GateEntity
  | RouteEntity
  | ControlEntity
  | FindingEntity
  | AnnotationEntity;

export interface FlowRoleProfile {
  role: FlowRole;
  name: string;
  defaultSpeedKph: number;
  color: string;
}
export interface ODDemand {
  id: string;
  name: string;
  role: FlowRole;
  origin: Point;
  destination: Point;
  trips: number;
  window: TimeWindow;
  priority: number;
}
export interface StrategyWeights {
  efficiency: number;
  safety: number;
  emergency: number;
  changeCost: number;
}
export interface AnalysisScenario {
  id: string;
  name: string;
  strategy: StrategyId;
  demands: ODDemand[];
  weights: StrategyWeights;
  bucketMinutes: number;
}

export interface ProjectSettings {
  workdaysPerYear: number;
  units: "metric";
  organization: string;
  defaultWalkingKph: number;
  defaultVehicleKph: number;
}
export interface Project {
  id: string;
  name: string;
  description: string;
  createdAt: string;
  updatedAt: string;
  archived: boolean;
  settings: ProjectSettings;
  activePhaseId: string;
}
export interface ConstructionPhase {
  id: string;
  projectId: string;
  name: string;
  order: number;
  startDate?: string;
  endDate?: string;
  activeDrawingId: string;
  activeCanvasVersionId: string;
  scenario?: AnalysisScenario;
  createdAt: string;
}
export interface DrawingVersion {
  id: string;
  projectId: string;
  phaseId: string;
  name: string;
  version: string;
  mimeType: string;
  blob?: Blob;
  objectUrl?: string;
  pageNumber?: number;
  calibration?: DrawingCalibration;
  createdAt: string;
}
export interface CanvasVersion {
  id: string;
  projectId: string;
  phaseId: string;
  drawingId: string;
  version: number;
  note: string;
  entities: CanvasEntity[];
  createdAt: string;
  parentId?: string;
}

export interface RouteResult {
  demandId: string;
  reachable: boolean;
  distanceMeters: number;
  travelMinutes: number;
  routeEntityIds: string[];
  directDistanceMeters: number;
  detourRatio: number;
}
export interface ConflictFinding {
  id: string;
  routeAId: string;
  routeBId: string;
  point: Point;
  severity: "warning" | "critical";
  score: number;
  reason: string;
}
export interface CapacityFinding {
  routeId: string;
  peakVolume: number;
  capacity: number;
  utilization: number;
  bucketStart: number;
}
export interface EmergencyResult {
  evacuationWorstMinutes: number | null;
  rescueWorstMinutes: number | null;
  fireAccessWorstMinutes: number | null;
  inaccessibleDemandIds: string[];
  criticalRouteIds: string[];
}
export interface AnalysisMetrics {
  averageDistance: number;
  totalMovementKilometers: number;
  conflictPoints: number;
  emergencyMinutes: number | null;
  unreachableTrips: number;
  peakUtilization: number;
  safetyScore: number;
  efficiencyScore: number;
  overallScore: number;
}
export type CheckStatus =
  "pass" | "fail" | "insufficient" | "not-applicable" | "manual";
export interface RuleEvidence {
  entityIds: string[];
  measured?: number;
  unit?: string;
  message: string;
}
export interface CheckResult {
  ruleId: string;
  status: CheckStatus;
  summary: string;
  evidence: RuleEvidence[];
}
export interface AnalysisResult {
  metrics: AnalysisMetrics;
  routes: RouteResult[];
  conflicts: ConflictFinding[];
  capacity: CapacityFinding[];
  emergency: EmergencyResult;
  checks: CheckResult[];
  assumptions: string[];
}
export interface AnalysisRun {
  id: string;
  projectId: string;
  phaseId: string;
  canvasVersionId: string;
  scenario: AnalysisScenario;
  result: AnalysisResult;
  algorithmVersion: string;
  rulePackVersion: string;
  aiSummary?: string;
  aiAdvisor?: AdvisorResponse;
  createdAt: string;
}

export interface StandardRule {
  id: string;
  editionId: string;
  title: string;
  source: string;
  clause: string;
  text: string;
  scope: string;
  status: "active" | "draft" | "inactive";
  checkType: "geometry" | "workflow" | "manual";
  custom: boolean;
  version: number;
  sourceUrl?: string;
}
export interface StandardEdition {
  id: string;
  name: string;
  version: string;
  effectiveDate: string;
  jurisdiction: "CN" | "enterprise";
  rules: StandardRule[];
}

export type PatchOperation =
  | { type: "move"; entityId: string; x: number; y: number }
  | { type: "create"; entity: CanvasEntity }
  | { type: "delete"; entityId: string }
  | { type: "replace-route"; entityId: string; points: Point[] }
  | { type: "update-property"; entityId: string; key: string; value: unknown };
export interface CanvasPatch {
  id: string;
  title: string;
  rationale: string;
  operations: PatchOperation[];
  evidence: string[];
}
export interface AdvisorResponse {
  diagnosis: string;
  evidence: string[];
  assumptions: string[];
  patch?: CanvasPatch;
  warnings?: string[];
}
export interface ReportSnapshot {
  id: string;
  projectId: string;
  phaseId: string;
  analysisRunId: string;
  drawingId: string;
  drawingBlob?: Blob;
  title: string;
  createdAt: string;
  aiNarrative: string;
  result: AnalysisResult;
  scenario: AnalysisScenario;
  canvasVersionId: string;
  rulePackVersion: string;
}
export interface ProjectTemplate {
  id: string;
  name: string;
  description: string;
  roles: FlowRoleProfile[];
  entities: CanvasEntity[];
  scenarios: AnalysisScenario[];
  standardEditionIds: string[];
  createdAt: string;
}
export interface AppSettings {
  id: "default";
  schemaVersion: 2;
  organization: string;
  workdaysPerYear: number;
  defaultWalkingKph: number;
  defaultVehicleKph: number;
  roleColors: Record<FlowRole, string>;
  aiRequired: true;
}

export interface AnalysisInput {
  entities: CanvasEntity[];
  calibration: DrawingCalibration;
  scenario: AnalysisScenario;
  standardRules: StandardRule[];
}

export const nowIso = () => new Date().toISOString();
export const uid = (prefix: string) =>
  `${prefix}-${typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : Math.random().toString(36).slice(2)}`;
