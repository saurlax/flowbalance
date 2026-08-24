"use client";
/* eslint-disable @next/next/no-img-element -- local IndexedDB blob URLs are not compatible with image optimization */

import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ChangeEvent,
  FormEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { useChat } from "@ai-sdk/react";
import {
  Activity,
  Archive,
  ArrowUp,
  BarChart3,
  BookOpenCheck,
  Bot,
  BriefcaseBusiness,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  Database,
  FileImage,
  FileStack,
  FileText,
  FolderKanban,
  ImagePlus,
  LayoutTemplate,
  MapPin,
  MousePointer2,
  PanelRightClose,
  PanelRightOpen,
  PencilRuler,
  Plus,
  Printer,
  Redo2,
  Route,
  Ruler,
  Save,
  Settings2,
  ShieldAlert,
  Sparkles,
  Trash2,
  Undo2,
  Users,
  Waypoints,
} from "lucide-react";
import type { CanvasTool } from "@/components/project-canvas";
import StandardsLibrary from "@/components/standards-library";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { applyCanvasPatch } from "@/lib/canvas-patch";
import {
  createProjectFromTemplate,
  demoScenarios,
  duplicatePhase,
  duplicateProject,
  ensureSeeded,
  getDb,
} from "@/lib/database";
import { fileToDisplayBlob } from "@/lib/drawing-import";
import type {
  AdvisorResponse,
  AnalysisRun,
  AnalysisScenario,
  CanvasEntity,
  CanvasPatch,
  CanvasVersion,
  ConstructionPhase,
  DrawingVersion,
  Project,
  ProjectTemplate,
  ReportSnapshot,
  RouteEntity,
  StrategyId,
} from "@/lib/domain";
import { nowIso, uid } from "@/lib/domain";
import {
  ANALYSIS_VERSION,
  RULE_PACK_VERSION,
  analyzeScenario,
  getStrategyInsight,
  strategies,
} from "@/lib/flow-analysis";
import { cn } from "@/lib/utils";

const ProjectCanvas = dynamic(() => import("@/components/project-canvas"), {
  ssr: false,
});
type ProjectView = "canvas" | "drawings" | "analyses" | "checks" | "reports";
const viewMeta: Record<ProjectView, { label: string; icon: typeof FileText }> =
  {
    canvas: { label: "画布", icon: Waypoints },
    drawings: { label: "图纸", icon: FileStack },
    analyses: { label: "分析记录", icon: Sparkles },
    checks: { label: "规范检查", icon: BookOpenCheck },
    reports: { label: "报告", icon: FileText },
  };
const messageText = (parts: Array<{ type: string; text?: string }>) =>
  parts
    .filter((p) => p.type === "text")
    .map((p) => p.text ?? "")
    .join("");

export interface FlowWorkspaceProps {
  projectId?: string;
  phaseId?: string;
  view?: ProjectView;
  globalView?: "projects" | "standards" | "templates" | "settings";
}

function AppSidebar({
  projects,
  activeProjectId,
}: {
  projects: Project[];
  activeProjectId?: string;
}) {
  const pathname = usePathname();
  const nav = [
    { href: "/projects", icon: FolderKanban, label: "项目" },
    { href: "/standards", icon: BookOpenCheck, label: "规范库" },
    { href: "/templates", icon: LayoutTemplate, label: "模板" },
  ];
  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="p-4">
        <Link
          href="/projects"
          className="flex items-center gap-3 overflow-hidden"
        >
          <div className="grid size-9 shrink-0 place-items-center rounded-xl bg-[#113c35] text-white">
            <Waypoints className="size-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 font-semibold">
              FlowBalance{" "}
              <Badge variant="secondary" className="h-5">
                Pro
              </Badge>
            </div>
            <p className="truncate text-xs text-muted-foreground">
              施工流线决策工作台
            </p>
          </div>
        </Link>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarMenu>
            {nav.map((item) => (
              <SidebarMenuItem key={item.href}>
                <SidebarMenuButton
                  isActive={pathname === item.href}
                  render={<Link href={item.href} />}
                >
                  <item.icon />
                  <span>{item.label}</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarGroup>
        {projects.length ? (
          <SidebarGroup>
            <SidebarGroupLabel>本机项目</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {projects.slice(0, 6).map((project) => (
                  <SidebarMenuItem key={project.id}>
                    <SidebarMenuButton
                      isActive={activeProjectId === project.id}
                      render={
                        <Link
                          href={`/projects/${project.id}/phases/${project.activePhaseId}/canvas`}
                        />
                      }
                    >
                      <BriefcaseBusiness />
                      <span>{project.name}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ) : null}
      </SidebarContent>
      <SidebarFooter className="p-3">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton render={<Link href="/settings" />}>
              <Settings2 />
              <span>应用设置</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" tooltip="本机专业版">
              <div className="grid size-8 place-items-center rounded-lg bg-muted text-xs font-semibold">
                单
              </div>
              <div className="grid flex-1 text-left text-xs">
                <span className="font-medium">本机专业版</span>
                <span className="text-muted-foreground">
                  IndexedDB 自动保存
                </span>
              </div>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}

function Metric({
  label,
  value,
  detail,
}: {
  label: string;
  value: string | number;
  detail: string;
}) {
  return (
    <Card>
      <CardHeader className="pb-1">
        <CardDescription>{label}</CardDescription>
        <CardTitle className="text-2xl">{value}</CardTitle>
      </CardHeader>
      <CardContent className="text-xs text-muted-foreground">
        {detail}
      </CardContent>
    </Card>
  );
}
function Empty({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: typeof FileText;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="grid min-h-[420px] place-items-center">
      <div className="max-w-sm text-center">
        <div className="mx-auto grid size-12 place-items-center rounded-2xl bg-muted">
          <Icon className="size-6 text-muted-foreground" />
        </div>
        <h2 className="mt-4 font-semibold">{title}</h2>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          {description}
        </p>
        {action && <div className="mt-4">{action}</div>}
      </div>
    </div>
  );
}

function ProjectManager({
  projects,
  onRefresh,
}: {
  projects: Project[];
  onRefresh: () => void;
}) {
  const router = useRouter();
  const [name, setName] = useState("");
  const create = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const project = await createProjectFromTemplate(name.trim());
    setName("");
    onRefresh();
    router.push(
      `/projects/${project.id}/phases/${project.activePhaseId}/canvas`,
    );
  };
  const archive = async (project: Project) => {
    await getDb().projects.update(project.id, {
      archived: !project.archived,
      updatedAt: nowIso(),
    });
    onRefresh();
  };
  const rename = async (project: Project) => {
    const nextName = prompt("项目名称", project.name)?.trim();
    if (!nextName) return;
    await getDb().projects.update(project.id, {
      name: nextName,
      updatedAt: nowIso(),
    });
    onRefresh();
  };
  const copy = async (project: Project) => {
    const next = await duplicateProject(project.id);
    onRefresh();
    router.push(`/projects/${next.id}/phases/${next.activePhaseId}/canvas`);
  };
  const remove = async (project: Project) => {
    if (!confirm(`确认删除“${project.name}”及其本机数据？`)) return;
    const db = getDb();
    await db.transaction(
      "rw",
      [
        db.projects,
        db.phases,
        db.drawings,
        db.canvasVersions,
        db.analyses,
        db.reports,
      ],
      async () => {
        await db.projects.delete(project.id);
        await db.phases.where("projectId").equals(project.id).delete();
        await db.drawings.where("projectId").equals(project.id).delete();
        await db.canvasVersions.where("projectId").equals(project.id).delete();
        await db.analyses.where("projectId").equals(project.id).delete();
        await db.reports.where("projectId").equals(project.id).delete();
      },
    );
    onRefresh();
  };
  return (
    <main className="flex-1 overflow-auto bg-[#f4f7f5] p-6">
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <Badge variant="outline">本机项目库</Badge>
            <h1 className="mt-3 text-3xl font-semibold tracking-tight">
              施工流线项目
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              按施工阶段冻结图纸、画布、分析和报告。所有内容只保存在当前浏览器。
            </p>
          </div>
          <form onSubmit={create} className="flex gap-2">
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="新项目名称"
              aria-label="新项目名称"
            />
            <Button type="submit" disabled={!name.trim()}>
              <Plus />
              从标准模板创建
            </Button>
          </form>
        </div>
        <div className="mt-7 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {projects.map((project) => (
            <Card
              key={project.id}
              className={project.archived ? "opacity-60" : ""}
            >
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="grid size-10 place-items-center rounded-xl bg-[#dcebe6] text-[#145d51]">
                    <PencilRuler />
                  </div>
                  <Badge variant={project.archived ? "outline" : "secondary"}>
                    {project.archived ? "已归档" : "进行中"}
                  </Badge>
                </div>
                <CardTitle className="mt-4">{project.name}</CardTitle>
                <CardDescription>{project.description}</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Database className="size-3" />
                  更新于 {new Date(project.updatedAt).toLocaleString("zh-CN")}
                </div>
                <div className="mt-4 flex gap-2">
                  <Button
                    className="flex-1"
                    onClick={() =>
                      router.push(
                        `/projects/${project.id}/phases/${project.activePhaseId}/canvas`,
                      )
                    }
                  >
                    打开工作台
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => rename(project)}
                    aria-label="重命名"
                  >
                    <PencilRuler />
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => copy(project)}
                    aria-label="复制"
                  >
                    <Copy />
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => archive(project)}
                    aria-label="归档"
                  >
                    <Archive />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => remove(project)}
                    aria-label="删除"
                  >
                    <Trash2 />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </main>
  );
}

function ProjectHeader({
  project,
  phase,
  phases,
  view,
  strategy,
  onStrategyChange,
  onPhaseChange,
  onAddPhase,
  chatOpen,
  onChatToggle,
}: {
  project: Project;
  phase: ConstructionPhase;
  phases: ConstructionPhase[];
  view: ProjectView;
  strategy: StrategyId;
  onStrategyChange: (id: StrategyId) => void;
  onPhaseChange: (id: string) => void;
  onAddPhase: () => void;
  chatOpen: boolean;
  onChatToggle: () => void;
}) {
  return (
    <>
      <header className="flex h-14 shrink-0 items-center justify-between border-b bg-background px-3">
        <div className="flex min-w-0 items-center gap-2">
          <SidebarTrigger />
          <Separator orientation="vertical" className="mx-1 h-5" />
          <span className="truncate font-medium">{project.name}</span>
          <select
            value={phase.id}
            onChange={(e) => onPhaseChange(e.target.value)}
            className="h-8 rounded-lg border bg-background px-2 text-sm"
          >
            {phases.map((item) => (
              <option key={item.id} value={item.id}>
                {item.order}. {item.name}
              </option>
            ))}
          </select>
          <Button variant="ghost" size="sm" onClick={onAddPhase}>
            <Plus />
            复制为下一阶段
          </Button>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline">
            <Save className="mr-1 size-3" />
            本机自动保存
          </Badge>
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={onChatToggle}
            aria-label={chatOpen ? "关闭 AI 面板" : "打开 AI 面板"}
          >
            {chatOpen ? <PanelRightClose /> : <PanelRightOpen />}
          </Button>
        </div>
      </header>
      <div className="flex min-h-12 shrink-0 flex-wrap items-center justify-between gap-2 border-b bg-background px-3">
        <nav className="flex h-full items-center gap-1" aria-label="项目导航">
          {(Object.keys(viewMeta) as ProjectView[]).map((id) => {
            const Icon = viewMeta[id].icon;
            return (
              <Link
                key={id}
                href={`/projects/${project.id}/phases/${phase.id}/${id}`}
                className={cn(
                  buttonVariants({ variant: "ghost", size: "sm" }),
                  view === id &&
                    "rounded-none border-b-2 border-[#145d51] text-[#145d51]",
                )}
              >
                <Icon />
                {viewMeta[id].label}
              </Link>
            );
          })}
        </nav>
        {view === "canvas" || view === "analyses" ? (
          <Tabs
            value={strategy}
            onValueChange={(value) => onStrategyChange(value as StrategyId)}
          >
            <TabsList>
              {strategies.map((s) => (
                <TabsTrigger key={s.id} value={s.id}>
                  {s.name}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        ) : null}
      </div>
    </>
  );
}

function EntityInspector({
  entity,
  onUpdate,
  onDelete,
  onDuplicate,
}: {
  entity: CanvasEntity | null;
  onUpdate: (patch: Partial<CanvasEntity>) => void;
  onDelete: () => void;
  onDuplicate: () => void;
}) {
  if (!entity)
    return (
      <div className="border-t p-3 text-xs leading-5 text-muted-foreground">
        选择对象后可编辑名称、路线宽度、速度、容量和隔离属性。
      </div>
    );
  return (
    <div className="space-y-3 border-t p-3">
      <div className="flex items-center justify-between">
        <Badge variant="outline">{entity.kind}</Badge>
        <div className="flex">
          <Button variant="ghost" size="icon-sm" onClick={onDuplicate}>
            <Copy />
          </Button>
          <Button variant="ghost" size="icon-sm" onClick={onDelete}>
            <Trash2 />
          </Button>
        </div>
      </div>
      <label className="grid gap-1 text-xs">
        名称
        <Input
          value={entity.name}
          onChange={(e) =>
            onUpdate({ name: e.target.value } as Partial<CanvasEntity>)
          }
        />
      </label>
      {entity.kind === "route" && (
        <>
          <div className="grid grid-cols-2 gap-2">
            <label className="grid gap-1 text-xs">
              净宽 m
              <Input
                type="number"
                value={entity.widthMeters}
                onChange={(e) =>
                  onUpdate({
                    widthMeters: Number(e.target.value),
                  } as Partial<RouteEntity>)
                }
              />
            </label>
            <label className="grid gap-1 text-xs">
              速度 km/h
              <Input
                type="number"
                value={entity.speedKph}
                onChange={(e) =>
                  onUpdate({
                    speedKph: Number(e.target.value),
                  } as Partial<RouteEntity>)
                }
              />
            </label>
            <label className="grid gap-1 text-xs">
              容量 /h
              <Input
                type="number"
                value={entity.capacityPerHour}
                onChange={(e) =>
                  onUpdate({
                    capacityPerHour: Number(e.target.value),
                  } as Partial<RouteEntity>)
                }
              />
            </label>
            <label className="grid gap-1 text-xs">
              视距 m
              <Input
                type="number"
                value={entity.visibilityMeters}
                onChange={(e) =>
                  onUpdate({
                    visibilityMeters: Number(e.target.value),
                  } as Partial<RouteEntity>)
                }
              />
            </label>
          </div>
          <label className="flex items-center gap-2 text-xs">
            <input
              type="checkbox"
              checked={entity.separated}
              onChange={(e) =>
                onUpdate({
                  separated: e.target.checked,
                } as Partial<RouteEntity>)
              }
            />
            已设置物理隔离
          </label>
          <label className="flex items-center gap-2 text-xs">
            <input
              type="checkbox"
              checked={entity.oneWay}
              onChange={(e) =>
                onUpdate({ oneWay: e.target.checked } as Partial<RouteEntity>)
              }
            />
            单向通行
          </label>
        </>
      )}
    </div>
  );
}

function AiPanel({
  project,
  phase,
  canvas,
  analysis,
  selected,
  onPatch,
  onAdvisor,
}: {
  project: Project;
  phase: ConstructionPhase;
  canvas: CanvasVersion;
  analysis: AnalysisRun | null;
  selected: CanvasEntity | null;
  onPatch: (patch: CanvasPatch) => void;
  onAdvisor: (response: AdvisorResponse) => Promise<void>;
}) {
  const [question, setQuestion] = useState(""),
    [advisorBusy, setAdvisorBusy] = useState(false),
    [advisorError, setAdvisorError] = useState(""),
    [advisorNotice, setAdvisorNotice] = useState(""),
    [aiStatus, setAiStatus] = useState<"checking" | "ready" | "missing">(
      "checking",
    );
  useEffect(() => {
    fetch("/api/ai-status")
      .then((response) => setAiStatus(response.ok ? "ready" : "missing"))
      .catch(() => setAiStatus("missing"));
  }, []);
  const { messages, sendMessage, status, error } = useChat();
  const busy = status === "streaming" || status === "submitted";
  const context = {
    project: { id: project.id, name: project.name },
    phase: { id: phase.id, name: phase.name },
    canvasVersion: {
      id: canvas.id,
      version: canvas.version,
      entities: canvas.entities,
    },
    analysis,
    selected,
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const text = question.trim();
    if (!text) return;
    void sendMessage({ text }, { body: context });
    setQuestion("");
  };
  const advise = async () => {
    if (!analysis) {
      setAdvisorError("请先运行确定性分析");
      return;
    }
    setAdvisorBusy(true);
    setAdvisorError("");
    setAdvisorNotice("正在上传冻结证据并等待模型生成结构化诊断…");
    try {
      const response = await fetch("/api/advisor", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(context),
        signal: AbortSignal.timeout(45_000),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "AI 建议失败");
      const advisor = data as AdvisorResponse;
      await onAdvisor(advisor);
      if (advisor.patch) onPatch(advisor.patch);
      setAdvisorNotice(
        advisor.patch
          ? "AI 诊断已保存，Patch 已进入画布叠加预览。"
          : (advisor.warnings?.[0] ??
              "AI 诊断已保存，本次没有生成画布 Patch。"),
      );
    } catch (e) {
      const message =
        e instanceof Error &&
        (e.name === "TimeoutError" || e.name === "AbortError")
          ? "AI 请求超过 45 秒，已停止等待。请重试或在应用设置中检查模型端点。"
          : e instanceof Error
            ? e.message
            : "AI 建议失败";
      setAdvisorError(message);
      setAdvisorNotice("");
    } finally {
      setAdvisorBusy(false);
    }
  };
  return (
    <aside className="fixed inset-y-0 right-0 z-50 flex w-[min(360px,calc(100vw-24px))] shrink-0 flex-col border-l bg-background shadow-xl lg:static lg:w-[360px] lg:shadow-none">
      <div className="flex h-14 items-center gap-2 border-b px-4">
        <Bot className="size-4" />
        <span className="text-sm font-medium">AI 决策参谋</span>
        <Badge variant="secondary" className="ml-auto">
          {aiStatus === "checking"
            ? "检测中"
            : aiStatus === "missing"
              ? "未配置"
              : busy || advisorBusy
                ? "处理中"
                : "就绪"}
        </Badge>
      </div>
      <div className="border-b p-3">
        <Button
          className="w-full"
          onClick={advise}
          disabled={!analysis || advisorBusy || aiStatus !== "ready"}
        >
          <Sparkles />
          {advisorBusy
            ? "正在生成，请稍候…"
            : analysis?.aiSummary
              ? "重新生成结构化建议"
              : "生成正式建议与 Patch"}
        </Button>
        <p className="mt-2 text-[11px] text-muted-foreground">
          确定性证据先计算，AI 只解释并提出待确认修改。
        </p>
        {aiStatus === "missing" && (
          <Alert variant="destructive" className="mt-3">
            <AlertTitle>AI 服务尚未配置</AlertTitle>
            <AlertDescription>
              在 .env.local 配置 OPENAI_COMPAT_BASE_URL、API_KEY 和
              MODEL，重启服务后即可生成诊断。
            </AlertDescription>
          </Alert>
        )}
        {advisorBusy && (
          <div className="mt-3 flex items-center gap-2 rounded-lg bg-muted p-3 text-xs">
            <Activity className="size-4 animate-spin" />
            {advisorNotice}
          </div>
        )}
        {!advisorBusy && advisorNotice && (
          <Alert className="mt-3">
            <CheckCircle2 />
            <AlertTitle>AI 请求完成</AlertTitle>
            <AlertDescription>{advisorNotice}</AlertDescription>
          </Alert>
        )}
        {advisorError && (
          <Alert variant="destructive" className="mt-3">
            <AlertTitle>AI 请求失败</AlertTitle>
            <AlertDescription>{advisorError}</AlertDescription>
          </Alert>
        )}
      </div>
      <ScrollArea className="min-h-0 flex-1">
        <div className="space-y-3 p-4">
          <div className="mr-7 rounded-2xl rounded-bl-sm bg-muted p-3 text-sm leading-6">
            我读取当前阶段、冻结画布和分析证据。所有修改都必须经过预览确认。
          </div>
          {selected && (
            <div className="rounded-xl border p-3 text-sm">
              <Badge variant="outline">当前选区</Badge>
              <p className="mt-2 font-medium">{selected.name}</p>
            </div>
          )}
          {analysis?.aiSummary && (
            <div className="mr-5 space-y-3 rounded-2xl rounded-bl-sm bg-[#e4f1ed] p-3 text-sm leading-6">
              <p>{analysis.aiSummary}</p>
              {analysis.aiAdvisor?.evidence.length ? (
                <div>
                  <p className="font-medium">引用证据</p>
                  <ul className="list-disc pl-5 text-xs">
                    {analysis.aiAdvisor.evidence.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
              ) : null}
              {analysis.aiAdvisor?.assumptions.length ? (
                <div>
                  <p className="font-medium">AI 假设</p>
                  <ul className="list-disc pl-5 text-xs">
                    {analysis.aiAdvisor.assumptions.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>
          )}
          {messages.map((m) => (
            <div
              key={m.id}
              className={
                m.role === "user"
                  ? "ml-8 rounded-2xl rounded-br-sm bg-primary p-3 text-sm text-primary-foreground"
                  : "mr-7 rounded-2xl rounded-bl-sm bg-muted p-3 text-sm"
              }
            >
              {messageText(m.parts)}
            </div>
          ))}
          {error && (
            <Alert variant="destructive">
              <AlertTitle>AI 对话失败</AlertTitle>
              <AlertDescription>{error.message}</AlertDescription>
            </Alert>
          )}
        </div>
      </ScrollArea>
      <form onSubmit={submit} className="border-t p-3">
        <div className="flex gap-2">
          <Input
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="询问当前证据或选区…"
            aria-label="询问智能参谋"
            disabled={busy}
          />
          <Button
            type="submit"
            size="icon"
            aria-label="发送问题"
            disabled={!question.trim() || busy}
          >
            <ArrowUp />
          </Button>
        </div>
      </form>
    </aside>
  );
}

function DrawingView({
  project,
  phase,
  drawing,
  onImported,
  onCalibrated,
}: {
  project: Project;
  phase: ConstructionPhase;
  drawing: DrawingVersion;
  onImported: () => void;
  onCalibrated: (pixel: number, meters: number) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const versions =
    useLiveQuery(
      () =>
        getDb()
          .drawings.where("phaseId")
          .equals(phase.id)
          .reverse()
          .sortBy("createdAt"),
      [phase.id],
    ) ?? [];
  const [pixel, setPixel] = useState(drawing.calibration?.pixelDistance ?? 100),
    [meters, setMeters] = useState(
      drawing.calibration?.realDistanceMeters ?? 20,
    ),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const importFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    setError("");
    try {
      let page = 1;
      if (file.type === "application/pdf") {
        const raw = window.prompt("输入需要导入的 PDF 页码", "1");
        page = Math.max(1, Number(raw) || 1);
      }
      const converted = await fileToDisplayBlob(file, page);
      const db = getDb(),
        id = uid("drawing"),
        createdAt = nowIso();
      await db.drawings.add({
        id,
        projectId: project.id,
        phaseId: phase.id,
        name: file.name,
        version: `V${Date.now().toString().slice(-4)}`,
        mimeType: converted.mimeType,
        blob: converted.blob,
        pageNumber: converted.pageNumber,
        createdAt,
      });
      await db.phases.update(phase.id, { activeDrawingId: id });
      onImported();
    } catch (err) {
      setError(err instanceof Error ? err.message : "图纸导入失败");
    } finally {
      setBusy(false);
      e.target.value = "";
    }
  };
  const activateDrawing = async (id: string) => {
    await getDb().phases.update(phase.id, { activeDrawingId: id });
    onImported();
  };
  return (
    <main className="flex-1 overflow-auto bg-[#f4f7f5] p-6">
      <div className="mx-auto max-w-5xl">
        <div className="flex items-end justify-between">
          <div>
            <h1 className="text-2xl font-semibold">图纸与比例校准</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              图片直接导入；PDF 选择页码后转为当前阶段底图。
            </p>
          </div>
          <>
            <input
              ref={inputRef}
              type="file"
              className="hidden"
              accept="image/png,image/jpeg,image/webp,application/pdf"
              onChange={importFile}
            />
            <Button onClick={() => inputRef.current?.click()} disabled={busy}>
              <ImagePlus />
              {busy ? "处理中" : "导入图纸"}
            </Button>
          </>
        </div>
        {error && (
          <Alert variant="destructive" className="mt-4">
            <AlertTitle>导入失败</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        <div className="mt-6 grid gap-5 lg:grid-cols-[1.4fr_1fr]">
          <Card>
            <CardHeader>
              <CardTitle>{drawing.name}</CardTitle>
              <CardDescription>
                {drawing.version} · {drawing.mimeType}
                {drawing.pageNumber ? ` · PDF 第 ${drawing.pageNumber} 页` : ""}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid aspect-[16/9] place-items-center overflow-hidden rounded-xl border bg-white">
                {drawing.blob ? (
                  <img
                    src={URL.createObjectURL(drawing.blob)}
                    alt="当前图纸"
                    className="h-full w-full object-contain"
                  />
                ) : (
                  <div className="text-center text-sm text-muted-foreground">
                    <FileImage className="mx-auto mb-3 size-10" />
                    示例网格图纸
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>两点比例尺校准</CardTitle>
              <CardDescription>
                在图纸测量工具中选择两个已知点，将像素距离与真实距离录入。
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <label className="grid gap-2 text-sm">
                两点像素距离
                <Input
                  type="number"
                  min="1"
                  value={pixel}
                  onChange={(e) => setPixel(Number(e.target.value))}
                />
              </label>
              <label className="grid gap-2 text-sm">
                真实距离（米）
                <Input
                  type="number"
                  min="0.1"
                  step="0.1"
                  value={meters}
                  onChange={(e) => setMeters(Number(e.target.value))}
                />
              </label>
              <Button
                className="w-full"
                onClick={() => onCalibrated(pixel, meters)}
                disabled={pixel <= 0 || meters <= 0}
              >
                <Ruler />
                保存校准
              </Button>
              {drawing.calibration ? (
                <Alert>
                  <CheckCircle2 />
                  <AlertTitle>已校准</AlertTitle>
                  <AlertDescription>
                    {drawing.calibration.metersPerPixel.toFixed(4)}{" "}
                    米/像素，可生成正式分析。
                  </AlertDescription>
                </Alert>
              ) : (
                <Alert variant="destructive">
                  <ShieldAlert />
                  <AlertTitle>尚未校准</AlertTitle>
                  <AlertDescription>
                    可以编辑画布，但不能冻结正式分析。
                  </AlertDescription>
                </Alert>
              )}
            </CardContent>
          </Card>
        </div>
        <Card className="mt-5">
          <CardHeader>
            <CardTitle className="text-base">阶段图纸版本</CardTitle>
            <CardDescription>
              切换底图不会删除旧版本；正式分析会冻结当前版本。
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {versions.map((version) => (
              <button
                type="button"
                key={version.id}
                onClick={() => activateDrawing(version.id)}
                className="flex w-full items-center justify-between rounded-lg border p-3 text-left hover:bg-muted"
              >
                <span>
                  <span className="block text-sm font-medium">
                    {version.name}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {version.version} ·{" "}
                    {new Date(version.createdAt).toLocaleString("zh-CN")}
                  </span>
                </span>
                {version.id === drawing.id ? (
                  <Badge>当前</Badge>
                ) : (
                  <Badge variant="outline">切换</Badge>
                )}
              </button>
            ))}
          </CardContent>
        </Card>
      </div>
    </main>
  );
}

function AnalysisView({
  strategy,
  scenario,
  result,
  runs,
  onRun,
  onStrategy,
  onDemandChange,
  onOpenAi,
}: {
  strategy: StrategyId;
  scenario: AnalysisScenario;
  result: AnalysisRun | null;
  runs: AnalysisRun[];
  onRun: () => void;
  onStrategy: (id: StrategyId) => void;
  onOpenAi: () => void;
  onDemandChange: (
    demandId: string,
    field: "trips" | "startMinute" | "endMinute",
    value: number,
  ) => void;
}) {
  const m = result?.result.metrics;
  return (
    <main className="flex-1 overflow-auto bg-[#f4f7f5] p-6">
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <Badge variant="outline">算法 {ANALYSIS_VERSION}</Badge>
            <h1 className="mt-3 text-2xl font-semibold">可复算流线分析</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              目标预设只改变公开权重；所有指标均由当前画布、OD 和时间窗计算。
            </p>
          </div>
          <Button onClick={onRun}>
            <Activity />
            运行确定性分析并冻结
          </Button>
        </div>
        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          {strategies.map((item) => (
            <Card
              key={item.id}
              className={
                strategy === item.id
                  ? "border-[#168675] ring-1 ring-[#168675]"
                  : ""
              }
              onClick={() => onStrategy(item.id)}
            >
              <CardHeader>
                <div className="flex justify-between">
                  <CardTitle className="text-base">{item.name}</CardTitle>
                  <Badge variant="secondary">{item.eyebrow}</Badge>
                </div>
                <CardDescription>{item.description}</CardDescription>
              </CardHeader>
              <CardContent className="grid grid-cols-4 gap-1 text-center text-[11px]">
                <span>
                  效率
                  <br />
                  {item.weights.efficiency * 100}%
                </span>
                <span>
                  安全
                  <br />
                  {item.weights.safety * 100}%
                </span>
                <span>
                  应急
                  <br />
                  {item.weights.emergency * 100}%
                </span>
                <span>
                  改造
                  <br />
                  {item.weights.changeCost * 100}%
                </span>
              </CardContent>
            </Card>
          ))}
        </div>
        <Card className="mt-5">
          <CardHeader>
            <CardTitle className="text-base">阶段 OD 与时间窗</CardTitle>
            <CardDescription>
              人次/车次和时段属于施工阶段输入；修改后需重新运行分析。
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {scenario.demands.map((demand) => (
              <div
                key={demand.id}
                className="grid items-end gap-2 rounded-lg border p-3 md:grid-cols-[1.4fr_.7fr_.7fr_.7fr]"
              >
                <div>
                  <p className="text-sm font-medium">{demand.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {demand.role} · {demand.id}
                  </p>
                </div>
                <label className="grid gap-1 text-xs">
                  人次/车次
                  <Input
                    type="number"
                    min="0"
                    value={demand.trips}
                    onChange={(event) =>
                      onDemandChange(
                        demand.id,
                        "trips",
                        Number(event.target.value),
                      )
                    }
                  />
                </label>
                <label className="grid gap-1 text-xs">
                  开始分钟
                  <Input
                    type="number"
                    min="0"
                    max="1440"
                    value={demand.window.startMinute}
                    onChange={(event) =>
                      onDemandChange(
                        demand.id,
                        "startMinute",
                        Number(event.target.value),
                      )
                    }
                  />
                </label>
                <label className="grid gap-1 text-xs">
                  结束分钟
                  <Input
                    type="number"
                    min="0"
                    max="1440"
                    value={demand.window.endMinute}
                    onChange={(event) =>
                      onDemandChange(
                        demand.id,
                        "endMinute",
                        Number(event.target.value),
                      )
                    }
                  />
                </label>
              </div>
            ))}
          </CardContent>
        </Card>
        {m ? (
          <>
            <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <Metric
                label="综合透明评分"
                value={m.overallScore}
                detail="按当前公开权重加权"
              />
              <Metric
                label="加权平均距离"
                value={`${m.averageDistance}m`}
                detail={`总移动量 ${m.totalMovementKilometers} km·次`}
              />
              <Metric
                label="时空冲突"
                value={`${m.conflictPoints} 处`}
                detail={`透明安全分 ${m.safetyScore}`}
              />
              <Metric
                label="最不利应急"
                value={
                  m.emergencyMinutes === null
                    ? "证据不足"
                    : `${m.emergencyMinutes} min`
                }
                detail={`峰值容量利用率 ${Math.round(m.peakUtilization * 100)}%`}
              />
            </div>
            <Alert className="mt-5">
              <Bot />
              <AlertTitle>
                {result.aiSummary
                  ? "第二阶段：AI 诊断已完成"
                  : "第一阶段已完成：等待 AI 诊断"}
              </AlertTitle>
              <AlertDescription className="mt-2">
                {result.aiSummary ? (
                  <div className="space-y-3">
                    <p>{result.aiSummary}</p>
                    <Button variant="outline" onClick={onOpenAi}>
                      查看证据、假设与 Patch
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <p>
                      路径、冲突、容量和规范证据已经冻结。下一步由 AI
                      引用这些证据生成诊断和受控画布修改建议。
                    </p>
                    <Button onClick={onOpenAi}>
                      <Sparkles />
                      打开 AI 诊断面板
                    </Button>
                  </div>
                )}
              </AlertDescription>
            </Alert>
            <Card className="mt-5">
              <CardHeader>
                <CardTitle className="text-base">决策摘要</CardTitle>
                <CardDescription>
                  {getStrategyInsight(strategy, result.result)}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid gap-3 md:grid-cols-2">
                  {result.result.assumptions.map((text) => (
                    <div key={text} className="rounded-lg bg-muted p-3 text-sm">
                      {text}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
            <div className="mt-5 grid gap-5 xl:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">1. OD 寻路证据</CardTitle>
                  <CardDescription>
                    图网络连通性、最短路径、直线距离和绕行率。
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-2">
                  {result.result.routes.map((route) => {
                    const demand = result.scenario.demands.find(
                      (item) => item.id === route.demandId,
                    );
                    return (
                      <div
                        key={route.demandId}
                        className="rounded-lg border p-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-sm font-medium">
                            {demand?.name ?? route.demandId}
                          </p>
                          <Badge
                            variant={
                              route.reachable ? "secondary" : "destructive"
                            }
                          >
                            {route.reachable ? "可达" : "不可达"}
                          </Badge>
                        </div>
                        <p className="mt-2 text-xs leading-5 text-muted-foreground">
                          距离 {route.distanceMeters.toFixed(1)}m · 预计{" "}
                          {route.travelMinutes.toFixed(2)}min · 绕行率{" "}
                          {route.detourRatio.toFixed(2)} · 路段{" "}
                          {route.routeEntityIds.join(" → ") || "无"}
                        </p>
                      </div>
                    );
                  })}
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">
                    2. 路段容量与时间桶
                  </CardTitle>
                  <CardDescription>
                    展示峰值负荷、容量、利用率及对应开始分钟。
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-2">
                  {result.result.capacity.map((finding) => (
                    <div
                      key={finding.routeId}
                      className="grid grid-cols-4 gap-2 rounded-lg border p-3 text-xs"
                    >
                      <span className="col-span-4 font-medium">
                        {finding.routeId}
                      </span>
                      <span>峰值 {finding.peakVolume}</span>
                      <span>容量 {finding.capacity}</span>
                      <span>
                        利用率 {(finding.utilization * 100).toFixed(1)}%
                      </span>
                      <span>{finding.bucketStart} 分钟</span>
                    </div>
                  ))}
                  {!result.result.capacity.length && (
                    <p className="text-sm text-muted-foreground">
                      没有可计算的路段负荷。
                    </p>
                  )}
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">3. 冲突计算明细</CardTitle>
                  <CardDescription>
                    严重度综合路线角色、交叉、暴露、速度、隔离与视距。
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-2">
                  {result.result.conflicts.map((finding) => (
                    <div key={finding.id} className="rounded-lg border p-3">
                      <div className="flex justify-between gap-2">
                        <p className="text-sm font-medium">
                          {finding.routeAId} × {finding.routeBId}
                        </p>
                        <Badge
                          variant={
                            finding.severity === "critical"
                              ? "destructive"
                              : "outline"
                          }
                        >
                          {finding.severity} · {finding.score}
                        </Badge>
                      </div>
                      <p className="mt-2 text-xs text-muted-foreground">
                        {finding.reason}；坐标 ({finding.point.x.toFixed(1)},{" "}
                        {finding.point.y.toFixed(1)})
                      </p>
                    </div>
                  ))}
                  {!result.result.conflicts.length && (
                    <p className="text-sm text-muted-foreground">
                      当前时空窗口内未识别到路线冲突。
                    </p>
                  )}
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">4. 应急最不利结果</CardTitle>
                  <CardDescription>
                    人员疏散、救援进入和消防车辆分别计算。
                  </CardDescription>
                </CardHeader>
                <CardContent className="grid grid-cols-3 gap-3 text-center text-sm">
                  {[
                    [
                      "人员疏散",
                      result.result.emergency.evacuationWorstMinutes,
                    ],
                    ["救援进入", result.result.emergency.rescueWorstMinutes],
                    [
                      "消防到达",
                      result.result.emergency.fireAccessWorstMinutes,
                    ],
                  ].map(([label, value]) => (
                    <div
                      key={String(label)}
                      className="rounded-lg bg-muted p-3"
                    >
                      <p className="text-xs text-muted-foreground">{label}</p>
                      <p className="mt-1 font-semibold">
                        {typeof value === "number"
                          ? `${value.toFixed(2)} min`
                          : "证据不足"}
                      </p>
                    </div>
                  ))}
                  <p className="col-span-3 text-left text-xs text-muted-foreground">
                    关键路段：
                    {result.result.emergency.criticalRouteIds.join("、") ||
                      "无"}
                    ；不可达需求：
                    {result.result.emergency.inaccessibleDemandIds.join("、") ||
                      "无"}
                  </p>
                </CardContent>
              </Card>
            </div>
          </>
        ) : (
          <Empty
            icon={BarChart3}
            title="尚无冻结分析"
            description={`当前“${scenario.name}”包含 ${scenario.demands.length} 组 OD 需求。完成图纸校准后运行分析。`}
            action={<Button onClick={onRun}>立即运行</Button>}
          />
        )}
        <div className="mt-6">
          <h2 className="font-semibold">历史记录</h2>
          <div className="mt-3 space-y-2">
            {runs.map((run) => (
              <Card key={run.id}>
                <CardContent className="flex items-center justify-between py-4">
                  <div>
                    <p className="text-sm font-medium">
                      {run.scenario.name} · 综合评分{" "}
                      {run.result.metrics.overallScore}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      画布 {run.canvasVersionId.slice(-8)} ·{" "}
                      {new Date(run.createdAt).toLocaleString("zh-CN")}
                    </p>
                  </div>
                  <Badge variant={run.aiSummary ? "default" : "outline"}>
                    {run.aiSummary ? "AI 已解读" : "待 AI 解读"}
                  </Badge>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}

function ChecksView({ run }: { run: AnalysisRun | null }) {
  const statusLabel = {
    pass: "通过",
    fail: "失败",
    insufficient: "证据不足",
    "not-applicable": "不适用",
    manual: "人工确认",
  };
  return (
    <main className="flex-1 overflow-auto bg-[#f4f7f5] p-6">
      <div className="mx-auto max-w-5xl">
        <h1 className="text-2xl font-semibold">项目规范检查</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          规则包 {RULE_PACK_VERSION} 与分析快照绑定，不随规范库后续修改而变化。
        </p>
        {run ? (
          <div className="mt-6 space-y-3">
            {run.result.checks.map((check) => (
              <Card key={check.ruleId}>
                <CardHeader className="flex-row items-start justify-between">
                  <div>
                    <CardTitle className="text-base">{check.ruleId}</CardTitle>
                    <CardDescription className="mt-1">
                      {check.summary}
                    </CardDescription>
                  </div>
                  <Badge
                    variant={
                      check.status === "pass"
                        ? "default"
                        : check.status === "fail"
                          ? "destructive"
                          : "outline"
                    }
                  >
                    {statusLabel[check.status]}
                  </Badge>
                </CardHeader>
                {check.evidence.length ? (
                  <CardContent className="space-y-2">
                    {check.evidence.map((e, i) => (
                      <div key={i} className="rounded-lg bg-muted p-3 text-sm">
                        {e.message}
                        {e.measured !== undefined
                          ? ` · ${e.measured}${e.unit ?? ""}`
                          : ""}
                      </div>
                    ))}
                  </CardContent>
                ) : null}
              </Card>
            ))}
          </div>
        ) : (
          <Empty
            icon={ClipboardCheck}
            title="暂无规范快照"
            description="先运行一次确定性分析，系统会将当前规则版本与几何证据一并冻结。"
          />
        )}
      </div>
    </main>
  );
}

function ReportDrawing({ blob }: { blob?: Blob }) {
  const url = useMemo(() => (blob ? URL.createObjectURL(blob) : null), [blob]);

  useEffect(() => {
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  }, [url]);

  return (
    <div className="grid aspect-[16/7] place-items-center overflow-hidden rounded-xl border bg-[#f8faf9]">
      {url ? (
        // IndexedDB drawing snapshots are local object URLs.
        <img
          src={url}
          alt="冻结的报告图纸"
          className="h-full w-full object-contain"
        />
      ) : (
        <div className="text-center text-sm text-muted-foreground">
          <FileImage className="mx-auto mb-2 size-8" />
          此报告未包含图纸快照
        </div>
      )}
    </div>
  );
}

function ReportsView({
  project,
  phase,
  run,
  reports,
  onGenerate,
}: {
  project: Project;
  phase: ConstructionPhase;
  run: AnalysisRun | null;
  reports: ReportSnapshot[];
  onGenerate: () => void;
}) {
  return (
    <main className="flex-1 overflow-auto bg-[#f4f7f5] p-6">
      <div className="mx-auto max-w-5xl">
        <div className="flex items-end justify-between">
          <div>
            <h1 className="text-2xl font-semibold">阶段分析报告</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              报告冻结图纸、画布、算法、规则与 AI 叙述。
            </p>
          </div>
          <Button onClick={onGenerate} disabled={!run?.aiSummary}>
            <FileText />
            生成报告快照
          </Button>
        </div>
        {run && !run.aiSummary && (
          <Alert className="mt-5">
            <Bot />
            <AlertTitle>需要 AI 正式建议</AlertTitle>
            <AlertDescription>
              先在右侧 AI 面板生成结构化建议，才能形成正式报告。
            </AlertDescription>
          </Alert>
        )}
        <div className="mt-6 space-y-4">
          {reports.map((report) => (
            <Card key={report.id} className="report-card">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle>{report.title}</CardTitle>
                    <CardDescription className="mt-1">
                      {project.name} · {phase.name} ·{" "}
                      {new Date(report.createdAt).toLocaleString("zh-CN")}
                    </CardDescription>
                  </div>
                  <Button variant="outline" onClick={() => window.print()}>
                    <Printer />
                    打印 / 另存 PDF
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-5">
                <ReportDrawing blob={report.drawingBlob} />
                <div className="grid grid-cols-4 gap-3">
                  {[
                    ["综合评分", report.result.metrics.overallScore],
                    ["平均距离", `${report.result.metrics.averageDistance}m`],
                    ["冲突", `${report.result.metrics.conflictPoints}处`],
                    [
                      "应急",
                      report.result.metrics.emergencyMinutes === null
                        ? "证据不足"
                        : `${report.result.metrics.emergencyMinutes}min`,
                    ],
                  ].map(([a, b]) => (
                    <div key={String(a)} className="rounded-lg bg-muted p-3">
                      <p className="text-xs text-muted-foreground">{a}</p>
                      <p className="mt-1 text-lg font-semibold">{b}</p>
                    </div>
                  ))}
                </div>
                <section>
                  <h3 className="font-semibold">AI 决策叙述</h3>
                  <p className="mt-2 text-sm leading-7">{report.aiNarrative}</p>
                </section>
                <section>
                  <h3 className="font-semibold">假设与责任边界</h3>
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
                    {report.result.assumptions.map((a) => (
                      <li key={a}>{a}</li>
                    ))}
                    <li>
                      本报告为辅助校核，不替代有资质工程人员的设计审查与签章。
                    </li>
                  </ul>
                </section>
              </CardContent>
            </Card>
          ))}
          {!reports.length && (
            <Empty
              icon={FileText}
              title="暂无报告"
              description="完成冻结分析和 AI 正式建议后，可生成不可变报告快照。"
            />
          )}
        </div>
      </div>
    </main>
  );
}

function TemplatesView() {
  const templates = useLiveQuery(() => getDb().templates.toArray(), []) ?? [];
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const duplicate = async (id: string) => {
    const source = await getDb().templates.get(id);
    if (!source) return;
    await getDb().templates.add({
      ...source,
      id: uid("template"),
      name: `${source.name}副本`,
      createdAt: nowIso(),
    });
  };
  const beginEdit = (template: ProjectTemplate) => {
    setEditingId(template.id);
    setName(template.name);
    setDescription(template.description);
  };
  const save = async () => {
    if (!editingId || !name.trim()) return;
    await getDb().templates.update(editingId, {
      name: name.trim(),
      description: description.trim(),
    });
    setEditingId(null);
  };
  return (
    <main className="flex-1 overflow-auto bg-[#f4f7f5] p-6">
      <div className="mx-auto max-w-5xl">
        <h1 className="text-2xl font-semibold">项目模板</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          模板冻结角色、初始对象、场景与规则包绑定。
        </p>
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {templates.map((t) => (
            <Card key={t.id}>
              <CardHeader>
                <CardTitle>{t.name}</CardTitle>
                <CardDescription>{t.description}</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex gap-2 text-xs text-muted-foreground">
                  <Badge variant="outline">{t.roles.length} 类角色</Badge>
                  <Badge variant="outline">{t.entities.length} 个对象</Badge>
                  <Badge variant="outline">
                    {t.standardEditionIds.length} 个规则包
                  </Badge>
                </div>
                <div className="mt-4 flex gap-2">
                  <Button variant="outline" onClick={() => duplicate(t.id)}>
                    <Copy />
                    复制模板
                  </Button>
                  <Button onClick={() => beginEdit(t)}>编辑模板</Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
        {editingId && (
          <Card className="mt-5">
            <CardHeader>
              <CardTitle className="text-base">模板编辑</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  aria-label="模板名称"
                />
                <Textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  aria-label="模板说明"
                />
                <div className="flex gap-2">
                  <Button onClick={save} disabled={!name.trim()}>
                    保存
                  </Button>
                  <Button variant="outline" onClick={() => setEditingId(null)}>
                    取消
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </main>
  );
}

function SettingsView() {
  const settings = useLiveQuery(() => getDb().settings.get("default"), []);
  const [ai, setAi] = useState<"checking" | "ready" | "missing">("checking");
  useEffect(() => {
    fetch("/api/ai-status")
      .then((r) => (r.ok ? setAi("ready") : setAi("missing")))
      .catch(() => setAi("missing"));
  }, []);
  if (!settings) return null;
  const update = async (key: string, value: string | number) => {
    await getDb().settings.update("default", { [key]: value });
  };
  return (
    <main className="flex-1 overflow-auto bg-[#f4f7f5] p-6">
      <div className="mx-auto max-w-3xl">
        <h1 className="text-2xl font-semibold">应用设置</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          单机默认值会用于新项目，现有冻结记录不受影响。
        </p>
        <Card className="mt-6">
          <CardHeader>
            <CardTitle className="text-base">分析默认值</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <label className="grid gap-2 text-sm">
              组织名称
              <Input
                defaultValue={settings.organization}
                onBlur={(e) => update("organization", e.target.value)}
              />
            </label>
            <label className="grid gap-2 text-sm">
              年度工作日
              <Input
                type="number"
                defaultValue={settings.workdaysPerYear}
                onBlur={(e) =>
                  update("workdaysPerYear", Number(e.target.value))
                }
              />
            </label>
            <label className="grid gap-2 text-sm">
              默认步行速度 km/h
              <Input
                type="number"
                defaultValue={settings.defaultWalkingKph}
                onBlur={(e) =>
                  update("defaultWalkingKph", Number(e.target.value))
                }
              />
            </label>
            <label className="grid gap-2 text-sm">
              默认车辆速度 km/h
              <Input
                type="number"
                defaultValue={settings.defaultVehicleKph}
                onBlur={(e) =>
                  update("defaultVehicleKph", Number(e.target.value))
                }
              />
            </label>
          </CardContent>
        </Card>
        <Card className="mt-4">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Bot />
              AI 服务
            </CardTitle>
            <CardDescription>
              AI 是正式建议与报告的必需能力，密钥仅由服务端环境变量读取。
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Alert variant={ai === "missing" ? "destructive" : "default"}>
              <AlertTitle>
                {ai === "checking"
                  ? "正在检查"
                  : ai === "ready"
                    ? "连接配置完整"
                    : "尚未配置"}
              </AlertTitle>
              <AlertDescription>
                {ai === "ready"
                  ? "可以生成结构化诊断、Patch 与报告叙述。"
                  : "请根据 .env.example 设置 OPENAI_COMPAT_BASE_URL、OPENAI_COMPAT_API_KEY 和 OPENAI_COMPAT_MODEL。"}
              </AlertDescription>
            </Alert>
          </CardContent>
        </Card>
        <Card className="mt-4">
          <CardHeader>
            <CardTitle className="text-base">本机数据</CardTitle>
            <CardDescription>
              数据仅保存在当前浏览器 IndexedDB。清除站点数据将导致永久丢失。
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    </main>
  );
}

export default function FlowWorkspace({
  projectId,
  phaseId,
  view = "canvas",
  globalView,
}: FlowWorkspaceProps) {
  const router = useRouter();
  const [revision, setRevision] = useState(0),
    [ready, setReady] = useState(false),
    [strategy, setStrategy] = useState<StrategyId>("balanced"),
    [chatOpen, setChatOpen] = useState(false),
    [tool, setTool] = useState<CanvasTool>("select"),
    [selectedId, setSelectedId] = useState<string | null>(null),
    [hiddenKinds, setHiddenKinds] = useState<string[]>([]),
    [pendingPatch, setPendingPatch] = useState<CanvasPatch | null>(null),
    [previewEntities, setPreviewEntities] = useState<CanvasEntity[] | null>(
      null,
    );
  useEffect(() => {
    ensureSeeded().then(() => setReady(true));
  }, []);
  const refresh = () => setRevision((v) => v + 1);
  void revision;
  const projects =
    useLiveQuery<Project[]>(
      async () =>
        ready
          ? await getDb().projects.orderBy("updatedAt").reverse().toArray()
          : [],
      [ready, revision],
    ) ?? [];
  const activeProject = useLiveQuery<Project | undefined>(
    async () =>
      ready && projectId ? await getDb().projects.get(projectId) : undefined,
    [ready, projectId, revision],
  );
  const phases =
    useLiveQuery<ConstructionPhase[]>(
      async () =>
        ready && projectId
          ? await getDb()
              .phases.where("projectId")
              .equals(projectId)
              .sortBy("order")
          : [],
      [ready, projectId, revision],
    ) ?? [];
  const phase = useLiveQuery<ConstructionPhase | undefined>(
    async () =>
      ready && phaseId ? await getDb().phases.get(phaseId) : undefined,
    [ready, phaseId, revision],
  );
  const drawing = useLiveQuery<DrawingVersion | undefined>(
    async () =>
      ready && phase?.activeDrawingId
        ? await getDb().drawings.get(phase.activeDrawingId)
        : undefined,
    [ready, phase?.activeDrawingId, revision],
  );
  const canvas = useLiveQuery<CanvasVersion | undefined>(
    async () =>
      ready && phase?.activeCanvasVersionId
        ? await getDb().canvasVersions.get(phase.activeCanvasVersionId)
        : undefined,
    [ready, phase?.activeCanvasVersionId, revision],
  );
  const runs =
    useLiveQuery<AnalysisRun[]>(
      async () =>
        ready && phaseId
          ? await getDb()
              .analyses.where("phaseId")
              .equals(phaseId)
              .reverse()
              .sortBy("createdAt")
          : [],
      [ready, phaseId, revision],
    ) ?? [];
  const reports =
    useLiveQuery<ReportSnapshot[]>(
      async () =>
        ready && phaseId
          ? await getDb()
              .reports.where("phaseId")
              .equals(phaseId)
              .reverse()
              .sortBy("createdAt")
          : [],
      [ready, phaseId, revision],
    ) ?? [];
  const currentRun =
    runs.find((run) => run.canvasVersionId === canvas?.id) ?? null;
  const backgroundUrl = useMemo(
    () => (drawing?.blob ? URL.createObjectURL(drawing.blob) : null),
    [drawing],
  );
  useEffect(
    () => () => {
      if (backgroundUrl) URL.revokeObjectURL(backgroundUrl);
    },
    [backgroundUrl],
  );
  const scenario = useMemo(() => {
    const base = structuredClone(
      phase?.scenario ??
        demoScenarios.find((s) => s.id === "scenario-balanced")!,
    );
    const selected = structuredClone(
      demoScenarios.find((s) => s.strategy === strategy) ?? base,
    );
    if (!selected.demands.length) selected.demands = base.demands;
    selected.weights = strategies.find((s) => s.id === strategy)!.weights;
    return selected;
  }, [strategy, phase?.scenario]);
  const updateDemand = async (
    demandId: string,
    field: "trips" | "startMinute" | "endMinute",
    value: number,
  ) => {
    if (!phase) return;
    const base = structuredClone(phase.scenario ?? demoScenarios[0]);
    base.demands = base.demands.map((demand) =>
      demand.id !== demandId
        ? demand
        : field === "trips"
          ? { ...demand, trips: Math.max(0, value) }
          : {
              ...demand,
              window: {
                ...demand.window,
                [field]: Math.max(0, Math.min(1440, value)),
              },
            },
    );
    await getDb().phases.update(phase.id, { scenario: base });
    refresh();
  };
  const saveCanvas = async (entities: CanvasEntity[], note: string) => {
    if (!canvas || !phase) return;
    const db = getDb();
    const versions = await db.canvasVersions
      .where("phaseId")
      .equals(phase.id)
      .toArray();
    const next: CanvasVersion = {
      ...canvas,
      id: uid("canvas"),
      version: Math.max(...versions.map((v) => v.version), 0) + 1,
      parentId: canvas.id,
      note,
      entities: structuredClone(entities),
      createdAt: nowIso(),
    };
    await db.canvasVersions.add(next);
    await db.phases.update(phase.id, { activeCanvasVersionId: next.id });
    if (activeProject)
      await db.projects.update(activeProject.id, { updatedAt: nowIso() });
    setSelectedId(null);
    setPreviewEntities(null);
    refresh();
  };
  const updateEntity = (patch: Partial<CanvasEntity>) => {
    if (!canvas || !selectedId) return;
    void saveCanvas(
      canvas.entities.map((e) =>
        e.id === selectedId ? ({ ...e, ...patch } as CanvasEntity) : e,
      ),
      `更新${canvas.entities.find((e) => e.id === selectedId)?.name}`,
    );
  };
  const deleteEntity = () => {
    if (!canvas || !selectedId) return;
    void saveCanvas(
      canvas.entities.filter((e) => e.id !== selectedId),
      "删除画布对象",
    );
  };
  const duplicateEntity = () => {
    if (!canvas || !selectedId) return;
    const source = canvas.entities.find((e) => e.id === selectedId);
    if (!source) return;
    const copy = {
      ...structuredClone(source),
      id: uid(source.kind),
      name: `${source.name}副本`,
    };
    void saveCanvas([...canvas.entities, copy], "复制画布对象");
  };
  const undo = async () => {
    if (!canvas?.parentId || !phase) return;
    await getDb().phases.update(phase.id, {
      activeCanvasVersionId: canvas.parentId,
    });
    refresh();
  };
  const redo = async () => {
    if (!canvas || !phase) return;
    const children = await getDb()
      .canvasVersions.where("phaseId")
      .equals(phase.id)
      .filter((version) => version.parentId === canvas.id)
      .toArray();
    const next = children.sort((a, b) => b.version - a.version)[0];
    if (!next) return;
    await getDb().phases.update(phase.id, { activeCanvasVersionId: next.id });
    refresh();
  };
  const runAnalysis = async () => {
    if (!canvas || !drawing?.calibration || !phase || !activeProject) {
      alert("请先在图纸页完成比例尺校准");
      return;
    }
    if (
      scenario.demands.some(
        (demand) => demand.window.startMinute >= demand.window.endMinute,
      )
    ) {
      alert("OD 时间窗的结束时间必须晚于开始时间");
      return;
    }
    const edition = await getDb().standards.get("cn-site-2026-08");
    if (!edition) return;
    const result = analyzeScenario({
      entities: canvas.entities,
      calibration: drawing.calibration,
      scenario,
      standardRules: edition.rules,
    });
    const run: AnalysisRun = {
      id: uid("analysis"),
      projectId: activeProject.id,
      phaseId: phase.id,
      canvasVersionId: canvas.id,
      scenario: structuredClone(scenario),
      result,
      algorithmVersion: ANALYSIS_VERSION,
      rulePackVersion: RULE_PACK_VERSION,
      createdAt: nowIso(),
    };
    await getDb().analyses.add(run);
    refresh();
    setChatOpen(true);
  };
  const updateAdvisor = async (advisor: AdvisorResponse) => {
    if (!currentRun) return;
    await getDb().analyses.update(currentRun.id, {
      aiSummary: advisor.diagnosis,
      aiAdvisor: structuredClone(advisor),
    });
    refresh();
  };
  const previewPatch = (patch: CanvasPatch) => {
    if (!canvas) return;
    try {
      setPreviewEntities(applyCanvasPatch(canvas.entities, patch));
      setPendingPatch(patch);
      if (activeProject && phase) {
        router.push(`/projects/${activeProject.id}/phases/${phase.id}/canvas`);
      }
    } catch (e) {
      alert(e instanceof Error ? e.message : "Patch 无效");
    }
  };
  const acceptPatch = async () => {
    if (previewEntities && pendingPatch)
      await saveCanvas(previewEntities, `接受 AI 建议：${pendingPatch.title}`);
    setPendingPatch(null);
    setPreviewEntities(null);
  };
  const calibrate = async (pixel: number, meters: number) => {
    if (!drawing) return;
    await getDb().drawings.update(drawing.id, {
      calibration: {
        pixelDistance: pixel,
        realDistanceMeters: meters,
        metersPerPixel: meters / pixel,
        northDegrees: 0,
        calibratedAt: nowIso(),
      },
    });
    refresh();
  };
  const addPhase = async () => {
    if (!phase || !activeProject) return;
    const name = prompt(
      "下一施工阶段名称",
      `阶段 ${phases.length + 1}`,
    )?.trim();
    if (!name) return;
    const next = await duplicatePhase(phase, name);
    await getDb().projects.update(activeProject.id, {
      activePhaseId: next.id,
      updatedAt: nowIso(),
    });
    refresh();
    router.push(`/projects/${activeProject.id}/phases/${next.id}/canvas`);
  };
  const generateReport = async () => {
    if (!currentRun?.aiSummary || !activeProject || !phase) return;
    const report: ReportSnapshot = {
      id: uid("report"),
      projectId: activeProject.id,
      phaseId: phase.id,
      analysisRunId: currentRun.id,
      drawingId: drawing?.id ?? "unknown",
      drawingBlob: drawing?.blob,
      title: `${activeProject.name} · ${phase.name}流线分析报告`,
      createdAt: nowIso(),
      aiNarrative: currentRun.aiSummary,
      result: structuredClone(currentRun.result),
      scenario: structuredClone(currentRun.scenario),
      canvasVersionId: currentRun.canvasVersionId,
      rulePackVersion: currentRun.rulePackVersion,
    };
    await getDb().reports.add(report);
    refresh();
  };
  if (!ready)
    return (
      <div className="grid h-svh place-items-center text-sm text-muted-foreground">
        正在打开本机项目库…
      </div>
    );
  const selected = canvas?.entities.find((e) => e.id === selectedId) ?? null;
  const global = globalView ?? (!projectId ? "projects" : null);
  return (
    <SidebarProvider>
      <AppSidebar
        projects={projects.filter((p) => !p.archived)}
        activeProjectId={projectId}
      />
      <SidebarInset className="h-svh min-w-0 overflow-hidden">
        {global === "projects" ? (
          <ProjectManager projects={projects} onRefresh={refresh} />
        ) : global === "standards" ? (
          <StandardsLibrary />
        ) : global === "templates" ? (
          <TemplatesView />
        ) : global === "settings" ? (
          <SettingsView />
        ) : activeProject && phase && drawing && canvas ? (
          <div className="flex h-full min-w-0 flex-col">
            <ProjectHeader
              project={activeProject}
              phase={phase}
              phases={phases}
              view={view}
              strategy={strategy}
              onStrategyChange={setStrategy}
              onPhaseChange={(id) =>
                router.push(
                  `/projects/${activeProject.id}/phases/${id}/${view}`,
                )
              }
              onAddPhase={addPhase}
              chatOpen={chatOpen}
              onChatToggle={() => setChatOpen((v) => !v)}
            />
            <div className="flex min-h-0 flex-1">
              {view === "canvas" ? (
                <div className="flex min-w-0 flex-1">
                  <aside className="flex w-14 shrink-0 flex-col items-center gap-1 border-r bg-background p-2">
                    {(
                      [
                        { id: "select", icon: MousePointer2, label: "选择" },
                        { id: "pan", icon: Users, label: "平移" },
                        { id: "facility", icon: MapPin, label: "区域" },
                        { id: "route", icon: Route, label: "路线" },
                        { id: "gate", icon: Waypoints, label: "出入口" },
                        { id: "annotation", icon: PencilRuler, label: "标注" },
                        { id: "measure", icon: Ruler, label: "测量" },
                      ] as Array<{
                        id: CanvasTool;
                        icon: typeof Route;
                        label: string;
                      }>
                    ).map((item) => (
                      <Button
                        key={item.id}
                        variant={tool === item.id ? "secondary" : "ghost"}
                        size="icon-sm"
                        aria-label={item.label}
                        title={item.label}
                        onClick={() => setTool(item.id)}
                      >
                        <item.icon />
                      </Button>
                    ))}
                    <Separator className="my-1" />
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={undo}
                      disabled={!canvas.parentId}
                      aria-label="撤销"
                    >
                      <Undo2 />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={redo}
                      aria-label="重做"
                    >
                      <Redo2 />
                    </Button>
                  </aside>
                  <div className="min-w-0 flex-1">
                    <ProjectCanvas
                      entities={(previewEntities ?? canvas.entities).map(
                        (entity) =>
                          hiddenKinds.includes(entity.kind)
                            ? { ...entity, hidden: true }
                            : entity,
                      )}
                      backgroundUrl={backgroundUrl}
                      selectedId={selectedId}
                      tool={tool}
                      analysis={currentRun?.result ?? null}
                      onSelect={setSelectedId}
                      onChange={(entities, note) =>
                        void saveCanvas(entities, note)
                      }
                    />
                    {pendingPatch && (
                      <div className="absolute bottom-6 left-1/2 z-20 flex -translate-x-1/2 items-center gap-3 rounded-xl border bg-background p-3 shadow-xl">
                        <div>
                          <p className="text-sm font-medium">
                            正在预览：{pendingPatch.title}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {pendingPatch.operations.length}{" "}
                            项修改尚未写入正式画布
                          </p>
                        </div>
                        <Button onClick={acceptPatch}>确认并创建新版本</Button>
                        <Button
                          variant="outline"
                          onClick={() => {
                            setPendingPatch(null);
                            setPreviewEntities(null);
                          }}
                        >
                          拒绝
                        </Button>
                      </div>
                    )}
                  </div>
                  <aside className="hidden w-64 shrink-0 border-l bg-background xl:block">
                    <div className="p-3">
                      <div className="flex justify-between text-xs text-muted-foreground">
                        <span>画布版本 V{canvas.version}</span>
                        <Badge
                          variant={
                            drawing.calibration ? "default" : "destructive"
                          }
                        >
                          {drawing.calibration ? "已校准" : "未校准"}
                        </Badge>
                      </div>
                      <Progress
                        className="mt-3"
                        value={Math.min(100, canvas.entities.length * 5)}
                      />
                      <div className="mt-3 flex flex-wrap gap-1">
                        {[
                          ["facility", "区域"],
                          ["route", "路线"],
                          ["gate", "出入口"],
                          ["annotation", "标注"],
                        ].map(([kind, label]) => (
                          <Button
                            key={kind}
                            variant={
                              hiddenKinds.includes(kind)
                                ? "outline"
                                : "secondary"
                            }
                            size="xs"
                            onClick={() =>
                              setHiddenKinds((current) =>
                                current.includes(kind)
                                  ? current.filter((item) => item !== kind)
                                  : [...current, kind],
                              )
                            }
                          >
                            {label}
                            {hiddenKinds.includes(kind) ? " · 隐藏" : ""}
                          </Button>
                        ))}
                      </div>
                    </div>
                    <EntityInspector
                      entity={selected}
                      onUpdate={updateEntity}
                      onDelete={deleteEntity}
                      onDuplicate={duplicateEntity}
                    />
                  </aside>
                </div>
              ) : view === "drawings" ? (
                <DrawingView
                  project={activeProject}
                  phase={phase}
                  drawing={drawing}
                  onImported={refresh}
                  onCalibrated={calibrate}
                />
              ) : view === "analyses" ? (
                <AnalysisView
                  strategy={strategy}
                  scenario={scenario}
                  result={currentRun}
                  runs={runs}
                  onRun={runAnalysis}
                  onStrategy={setStrategy}
                  onDemandChange={updateDemand}
                  onOpenAi={() => setChatOpen(true)}
                />
              ) : view === "checks" ? (
                <ChecksView run={currentRun} />
              ) : (
                <ReportsView
                  project={activeProject}
                  phase={phase}
                  run={currentRun}
                  reports={reports}
                  onGenerate={generateReport}
                />
              )}{" "}
              {chatOpen && (
                <AiPanel
                  project={activeProject}
                  phase={phase}
                  canvas={canvas}
                  analysis={currentRun}
                  selected={selected}
                  onPatch={previewPatch}
                  onAdvisor={updateAdvisor}
                />
              )}
            </div>
          </div>
        ) : (
          <Empty
            icon={FolderKanban}
            title="项目不存在"
            description="该项目或施工阶段已删除。"
            action={
              <Link href="/projects" className={buttonVariants()}>
                返回项目库
              </Link>
            }
          />
        )}
      </SidebarInset>
    </SidebarProvider>
  );
}
