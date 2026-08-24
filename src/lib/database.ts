"use client";

import Dexie, { type EntityTable } from "dexie";
import type {
  AnalysisRun,
  AppSettings,
  CanvasVersion,
  ConstructionPhase,
  DrawingVersion,
  Project,
  ProjectTemplate,
  ReportSnapshot,
  StandardEdition,
} from "@/lib/domain";
import {
  demoEntities,
  demoScenarios,
  defaultSettings,
  seedRecords,
  standardEdition,
} from "@/lib/seed";

export class FlowBalanceDatabase extends Dexie {
  projects!: EntityTable<Project, "id">;
  phases!: EntityTable<ConstructionPhase, "id">;
  drawings!: EntityTable<DrawingVersion, "id">;
  canvasVersions!: EntityTable<CanvasVersion, "id">;
  analyses!: EntityTable<AnalysisRun, "id">;
  reports!: EntityTable<ReportSnapshot, "id">;
  templates!: EntityTable<ProjectTemplate, "id">;
  standards!: EntityTable<StandardEdition, "id">;
  settings!: EntityTable<AppSettings, "id">;

  constructor() {
    super("flowbalance");
    this.version(1).stores({
      projects: "id, name, updatedAt, archived",
      phases: "id, projectId, [projectId+order]",
      drawings: "id, projectId, phaseId, createdAt",
      canvasVersions: "id, projectId, phaseId, [phaseId+version], createdAt",
      analyses: "id, projectId, phaseId, canvasVersionId, createdAt",
      reports: "id, projectId, phaseId, analysisRunId, createdAt",
      templates: "id, name, createdAt",
      standards: "id, version, effectiveDate",
      settings: "id",
    });
    this.version(2)
      .stores({ settings: "id,schemaVersion" })
      .upgrade(async (transaction) => {
        await transaction
          .table("settings")
          .toCollection()
          .modify({ schemaVersion: 2 });
      });
  }
}

let instance: FlowBalanceDatabase | null = null;
export function getDb() {
  if (typeof window === "undefined")
    throw new Error("IndexedDB 只能在浏览器中使用");
  instance ??= new FlowBalanceDatabase();
  return instance;
}

export async function ensureSeeded(db = getDb()) {
  if (await db.projects.count()) return;
  const { project, phase, drawing, template, createdAt } = seedRecords();
  await db.transaction(
    "rw",
    [
      db.projects,
      db.phases,
      db.drawings,
      db.canvasVersions,
      db.templates,
      db.standards,
      db.settings,
    ],
    async () => {
      await db.projects.put(project);
      await db.phases.put(phase);
      await db.drawings.put(drawing);
      await db.canvasVersions.put({
        id: "canvas-v1",
        projectId: project.id,
        phaseId: phase.id,
        drawingId: drawing.id,
        version: 1,
        note: "示例基线",
        entities: structuredClone(demoEntities),
        createdAt,
      });
      await db.templates.put(template);
      await db.standards.put(standardEdition);
      await db.settings.put(defaultSettings);
    },
  );
}

export async function duplicatePhase(source: ConstructionPhase, name: string) {
  const db = getDb();
  const canvas = await db.canvasVersions.get(source.activeCanvasVersionId);
  const drawing = await db.drawings.get(source.activeDrawingId);
  if (!canvas || !drawing) throw new Error("阶段数据不完整");
  const id = `phase-${crypto.randomUUID()}`;
  const createdAt = new Date().toISOString();
  const phases = await db.phases
    .where("projectId")
    .equals(source.projectId)
    .toArray();
  const drawingId = `drawing-${crypto.randomUUID()}`;
  const canvasId = `canvas-${crypto.randomUUID()}`;
  const next: ConstructionPhase = {
    ...source,
    id,
    name,
    order: Math.max(...phases.map((item) => item.order), 0) + 1,
    activeDrawingId: drawingId,
    activeCanvasVersionId: canvasId,
    createdAt,
  };
  await db.transaction(
    "rw",
    [db.phases, db.drawings, db.canvasVersions],
    async () => {
      await db.phases.add(next);
      await db.drawings.add({
        ...drawing,
        id: drawingId,
        phaseId: id,
        name: `${name}图纸`,
        createdAt,
      });
      await db.canvasVersions.add({
        ...canvas,
        id: canvasId,
        phaseId: id,
        drawingId,
        version: 1,
        parentId: canvas.id,
        note: `复制自${source.name}`,
        createdAt,
        entities: structuredClone(canvas.entities),
      });
    },
  );
  return next;
}

export async function createProjectFromTemplate(
  name: string,
  templateId = "template-site",
) {
  const db = getDb();
  const template = await db.templates.get(templateId);
  if (!template) throw new Error("找不到项目模板");
  const createdAt = new Date().toISOString();
  const id = `project-${crypto.randomUUID()}`;
  const phaseId = `phase-${crypto.randomUUID()}`;
  const drawingId = `drawing-${crypto.randomUUID()}`;
  const canvasId = `canvas-${crypto.randomUUID()}`;
  const project: Project = {
    id,
    name,
    description: template.description,
    createdAt,
    updatedAt: createdAt,
    archived: false,
    activePhaseId: phaseId,
    settings: {
      workdaysPerYear: 250,
      units: "metric",
      organization: "本机设计团队",
      defaultWalkingKph: 4.5,
      defaultVehicleKph: 12,
    },
  };
  await db.transaction(
    "rw",
    [db.projects, db.phases, db.drawings, db.canvasVersions],
    async () => {
      await db.projects.add(project);
      await db.drawings.add({
        id: drawingId,
        projectId: id,
        phaseId,
        name: "未导入图纸",
        version: "V1.0",
        mimeType: "none",
        createdAt,
      });
      await db.canvasVersions.add({
        id: canvasId,
        projectId: id,
        phaseId,
        drawingId,
        version: 1,
        note: "由模板创建",
        entities: structuredClone(template.entities),
        createdAt,
      });
      await db.phases.add({
        id: phaseId,
        projectId: id,
        name: "地基与基础",
        order: 1,
        activeDrawingId: drawingId,
        activeCanvasVersionId: canvasId,
        scenario: structuredClone(template.scenarios[0]),
        createdAt,
      });
    },
  );
  return project;
}

export async function duplicateProject(sourceId: string) {
  const db = getDb();
  const source = await db.projects.get(sourceId);
  if (!source) throw new Error("项目不存在");
  const sourcePhases = await db.phases
    .where("projectId")
    .equals(sourceId)
    .sortBy("order");
  const createdAt = new Date().toISOString(),
    id = `project-${crypto.randomUUID()}`;
  const phaseMap = new Map<string, string>(),
    drawingMap = new Map<string, string>(),
    canvasMap = new Map<string, string>();
  for (const phase of sourcePhases) {
    phaseMap.set(phase.id, `phase-${crypto.randomUUID()}`);
    drawingMap.set(phase.activeDrawingId, `drawing-${crypto.randomUUID()}`);
    canvasMap.set(phase.activeCanvasVersionId, `canvas-${crypto.randomUUID()}`);
  }
  const project: Project = {
    ...source,
    id,
    name: `${source.name}副本`,
    createdAt,
    updatedAt: createdAt,
    activePhaseId: phaseMap.get(source.activePhaseId) ?? "",
  };
  await db.transaction(
    "rw",
    [db.projects, db.phases, db.drawings, db.canvasVersions],
    async () => {
      await db.projects.add(project);
      for (const phase of sourcePhases) {
        const sourceDrawing = await db.drawings.get(phase.activeDrawingId),
          sourceCanvas = await db.canvasVersions.get(
            phase.activeCanvasVersionId,
          );
        const nextPhaseId = phaseMap.get(phase.id)!;
        if (!sourceDrawing || !sourceCanvas) continue;
        await db.drawings.add({
          ...sourceDrawing,
          id: drawingMap.get(sourceDrawing.id)!,
          projectId: id,
          phaseId: nextPhaseId,
          createdAt,
        });
        await db.canvasVersions.add({
          ...sourceCanvas,
          id: canvasMap.get(sourceCanvas.id)!,
          projectId: id,
          phaseId: nextPhaseId,
          drawingId: drawingMap.get(sourceDrawing.id)!,
          version: 1,
          parentId: undefined,
          entities: structuredClone(sourceCanvas.entities),
          createdAt,
        });
        await db.phases.add({
          ...phase,
          id: nextPhaseId,
          projectId: id,
          activeDrawingId: drawingMap.get(sourceDrawing.id)!,
          activeCanvasVersionId: canvasMap.get(sourceCanvas.id)!,
          createdAt,
        });
      }
    },
  );
  return project;
}

export async function resetDemo() {
  const db = getDb();
  await db.delete();
  instance = null;
  await ensureSeeded();
}

export { demoScenarios };
