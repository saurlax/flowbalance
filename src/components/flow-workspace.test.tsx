import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Dexie from "dexie";
import FlowWorkspace from "./flow-workspace";
import { FlowBalanceDatabase, getDb, resetDemo } from "@/lib/database";

vi.mock("next/navigation", () => ({
  usePathname: () => "/projects",
  useRouter: () => ({ push: vi.fn() }),
}));
vi.mock("next/dynamic", () => ({
  default: () => () => <div data-testid="project-canvas" />,
}));

describe("FlowWorkspace local project library", () => {
  beforeEach(async () => {
    try {
      await getDb().delete();
    } catch {}
    await resetDemo();
  });
  it("loads the seeded professional project from IndexedDB", async () => {
    render(<FlowWorkspace globalView="projects" />);
    expect(
      (await screen.findAllByText("深圳湾科创中心")).length,
    ).toBeGreaterThan(0);
    expect(screen.getByText(/IndexedDB/)).toBeInTheDocument();
  });
  it("creates a persistent project from the standard template", async () => {
    const user = userEvent.setup();
    render(<FlowWorkspace globalView="projects" />);
    await screen.findAllByText("深圳湾科创中心");
    await user.type(screen.getByLabelText("新项目名称"), "前海施工项目");
    await user.click(screen.getByRole("button", { name: /从标准模板创建/ }));
    expect(
      await getDb().projects.where("name").equals("前海施工项目").count(),
    ).toBe(1);
  });
  it("migrates v1 application settings to schema v2", async () => {
    await getDb().delete();
    const legacy = new Dexie("flowbalance");
    legacy.version(1).stores({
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
    await legacy.table("settings").put({
      id: "default",
      organization: "旧版单位",
      workdaysPerYear: 250,
    });
    legacy.close();

    const upgraded = new FlowBalanceDatabase();
    const settings = await upgraded.settings.get("default");
    expect(settings?.schemaVersion).toBe(2);
    expect(settings?.organization).toBe("旧版单位");
    upgraded.close();
  });
});
