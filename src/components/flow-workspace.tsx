"use client";

import dynamic from "next/dynamic";
import { ChangeEvent, FormEvent, useCallback, useRef, useState } from "react";
import { useChat } from "@ai-sdk/react";
import { ArrowUp, BookOpenCheck, Bot, Boxes, BriefcaseBusiness, ChevronDown, FileStack, FileText, FolderKanban, ImagePlus, LayoutTemplate, MoreHorizontal, PanelRightClose, PanelRightOpen, Plus, Settings2, Sparkles, Waypoints } from "lucide-react";
import StandardsLibrary from "@/components/standards-library";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupContent, SidebarGroupLabel, SidebarHeader, SidebarInset, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { CanvasEntity, CanvasSnapshot } from "@/lib/canvas-model";
import { analyzeStrategy, strategies, type StrategyId } from "@/lib/flow-analysis";

const ProjectCanvas = dynamic(() => import("@/components/project-canvas"), { ssr: false });
type GlobalSection = "projects" | "standards" | "templates";
const messageText = (parts: Array<{ type: string; text?: string }>) => parts.filter((part) => part.type === "text").map((part) => part.text ?? "").join("");

function AppSidebar({ section, onSectionChange }: { section: GlobalSection; onSectionChange: (section: GlobalSection) => void }) {
  const nav = [["projects",FolderKanban,"项目"],["standards",BookOpenCheck,"规范库"],["templates",LayoutTemplate,"模板"]] as const;
  return <Sidebar collapsible="icon"><SidebarHeader className="p-4"><div className="flex items-center gap-3 overflow-hidden"><div className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground"><Waypoints className="size-5"/></div><div className="min-w-0"><div className="flex items-center gap-2 font-semibold">FlowBalance <Badge variant="secondary" className="h-5">Beta</Badge></div><p className="truncate text-xs text-muted-foreground">空间协同工作台</p></div></div></SidebarHeader><SidebarContent><SidebarGroup><SidebarMenu>{nav.map(([id,Icon,label]) => <SidebarMenuItem key={id}><SidebarMenuButton isActive={section === id} tooltip={label} onClick={() => onSectionChange(id)}><Icon/><span>{label}</span></SidebarMenuButton></SidebarMenuItem>)}</SidebarMenu></SidebarGroup>{section === "projects" ? <SidebarGroup><SidebarGroupLabel>最近项目</SidebarGroupLabel><SidebarGroupContent><SidebarMenu><SidebarMenuItem><SidebarMenuButton isActive tooltip="深圳湾科创中心"><BriefcaseBusiness/><span>深圳湾科创中心</span></SidebarMenuButton></SidebarMenuItem><SidebarMenuItem><SidebarMenuButton tooltip="前海综合体"><Boxes/><span>前海综合体</span></SidebarMenuButton></SidebarMenuItem><SidebarMenuItem><SidebarMenuButton tooltip="创建项目"><Plus/><span>创建项目</span></SidebarMenuButton></SidebarMenuItem></SidebarMenu></SidebarGroupContent></SidebarGroup> : null}</SidebarContent><SidebarFooter className="p-3"><SidebarMenu><SidebarMenuItem><SidebarMenuButton tooltip="设置"><Settings2/><span>团队设置</span></SidebarMenuButton></SidebarMenuItem><SidebarMenuItem><SidebarMenuButton size="lg" tooltip="林工"><div className="grid size-8 place-items-center rounded-lg bg-muted text-xs font-semibold">林</div><div className="grid flex-1 text-left text-xs"><span className="font-medium">林工</span><span className="text-muted-foreground">项目管理员</span></div><MoreHorizontal/></SidebarMenuButton></SidebarMenuItem></SidebarMenu></SidebarFooter></Sidebar>;
}

function ProjectHeader({ strategy, onStrategyChange, onImport, chatOpen, onChatToggle }: { strategy: StrategyId; onStrategyChange: (value: StrategyId) => void; onImport: (event: ChangeEvent<HTMLInputElement>) => void; chatOpen: boolean; onChatToggle: () => void }) {
  const inputRef = useRef<HTMLInputElement>(null);
  return <><header className="flex h-14 shrink-0 items-center justify-between border-b bg-background px-3"><div className="flex min-w-0 items-center gap-2"><SidebarTrigger/><Separator orientation="vertical" className="mx-1 h-5"/><Button variant="ghost" className="min-w-0 justify-start px-2"><span className="truncate font-medium">深圳湾科创中心</span><ChevronDown/></Button><Badge variant="outline" className="hidden sm:flex">图纸 V2.4</Badge></div><div className="flex items-center gap-2"><input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={onImport}/><Button variant="outline" size="sm" onClick={() => inputRef.current?.click()}><ImagePlus/>导入图纸</Button><Button variant="ghost" size="icon-sm" onClick={onChatToggle} aria-label={chatOpen ? "关闭 AI 面板" : "打开 AI 面板"}>{chatOpen ? <PanelRightClose/> : <PanelRightOpen/>}</Button></div></header><div className="flex h-12 shrink-0 items-center justify-between border-b bg-background px-3"><nav className="flex h-full items-center gap-1" aria-label="项目导航"><Button variant="ghost" size="sm" className="h-full rounded-none border-b-2 border-primary">画布</Button><Button variant="ghost" size="sm"><FileStack/>图纸</Button><Button variant="ghost" size="sm"><Sparkles/>分析记录</Button><Button variant="ghost" size="sm"><BookOpenCheck/>规范检查</Button><Button variant="ghost" size="sm"><FileText/>报告</Button></nav><Tabs value={strategy} onValueChange={(value) => onStrategyChange(value as StrategyId)}><TabsList>{strategies.map((item) => <TabsTrigger key={item.id} value={item.id}>{item.name}</TabsTrigger>)}</TabsList></Tabs></div></>;
}

function AiChat({ selected, snapshot, strategy }: { selected: CanvasEntity | null; snapshot: CanvasSnapshot | null; strategy: StrategyId }) {
  const [question, setQuestion] = useState("");
  const { messages, sendMessage, status, error } = useChat();
  const busy = status === "streaming" || status === "submitted";
  const submit = (event: FormEvent) => { event.preventDefault(); const text = question.trim(); if (!text) return; void sendMessage({ text }, { body: { project: { id: "project-shenzhen-bay", name: "深圳湾科创中心", drawingVersion: "V2.4" }, strategy, metrics: analyzeStrategy(strategy), canvas: snapshot } }); setQuestion(""); };
  const askAboutSelection = () => { if (!selected) return; const text = `分析画布中选中的“${selected.name}”，说明风险并给出可执行的调整建议。`; void sendMessage({ text }, { body: { project: { id: "project-shenzhen-bay", name: "深圳湾科创中心", drawingVersion: "V2.4" }, strategy, metrics: analyzeStrategy(strategy), canvas: snapshot } }); };
  return <aside className="flex w-[360px] shrink-0 flex-col border-l bg-background"><div className="flex h-14 items-center gap-2 border-b px-4"><Bot className="size-4"/><span className="text-sm font-medium">AI 协同</span><Badge variant="secondary" className="ml-auto">{busy ? "处理中" : "就绪"}</Badge></div>{selected ? <div className="border-b p-3"><button type="button" onClick={askAboutSelection} className="flex w-full items-center gap-3 rounded-lg border bg-muted/40 p-3 text-left hover:bg-muted"><div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{selected.name}</p><p className="mt-0.5 text-xs text-muted-foreground">已选中 · 点击让 AI 分析</p></div><Sparkles className="size-4 text-muted-foreground"/></button></div> : null}<ScrollArea className="min-h-0 flex-1"><div className="space-y-4 p-4"><div className="mr-7 rounded-2xl rounded-bl-sm bg-muted p-3 text-sm leading-6">我可以读取当前项目、画布对象和选区。选择图形后，可以让我解释问题或提出修改建议。</div>{messages.map((message) => <div key={message.id} className={message.role === "user" ? "ml-8 rounded-2xl rounded-br-sm bg-primary p-3 text-sm leading-6 text-primary-foreground" : "mr-7 rounded-2xl rounded-bl-sm bg-muted p-3 text-sm leading-6"}>{messageText(message.parts)}</div>)}{error ? <Alert variant="destructive"><AlertTitle>AI 请求失败</AlertTitle><AlertDescription>{error.message}</AlertDescription></Alert> : null}</div></ScrollArea><form onSubmit={submit} className="border-t p-3"><div className="flex gap-2"><Input value={question} onChange={(event) => setQuestion(event.target.value)} placeholder={selected ? `询问“${selected.name}”…` : "询问项目或画布…"} aria-label="询问智能参谋" disabled={busy}/><Button type="submit" size="icon" aria-label="发送问题" disabled={!question.trim() || busy}><ArrowUp/></Button></div><p className="mt-2 text-center text-[11px] text-muted-foreground">AI 只提出建议，画布修改需由用户确认</p></form></aside>;
}

export default function FlowWorkspace() {
  const [section, setSection] = useState<GlobalSection>("projects");
  const [strategy, setStrategy] = useState<StrategyId>("balanced");
  const [chatOpen, setChatOpen] = useState(true);
  const [backgroundUrl, setBackgroundUrl] = useState<string | null>(null);
  const [selected, setSelected] = useState<CanvasEntity | null>(null);
  const [snapshot, setSnapshot] = useState<CanvasSnapshot | null>(null);
  const onSnapshotChange = useCallback((value: CanvasSnapshot) => setSnapshot(value), []);
  const onSelectionChange = useCallback((value: CanvasEntity | null) => setSelected(value), []);
  const importDrawing = (event: ChangeEvent<HTMLInputElement>) => { const file = event.target.files?.[0]; if (!file) return; const reader = new FileReader(); reader.onload = () => setBackgroundUrl(String(reader.result)); reader.readAsDataURL(file); event.target.value = ""; };

  return <SidebarProvider><AppSidebar section={section} onSectionChange={setSection}/><SidebarInset className="h-svh min-w-0 overflow-hidden">{section === "standards" ? <><header className="flex h-14 items-center border-b px-3"><SidebarTrigger/><Separator orientation="vertical" className="mx-3 h-5"/><span className="text-sm font-medium">组织规范库</span></header><StandardsLibrary/></> : section === "templates" ? <div className="grid h-full place-items-center bg-muted/30"><div className="text-center"><LayoutTemplate className="mx-auto size-8 text-muted-foreground"/><h1 className="mt-3 font-medium">模板</h1><p className="mt-1 text-sm text-muted-foreground">项目和规范模板将在此集中管理。</p></div></div> : <div className="flex h-full min-w-0 flex-col"><ProjectHeader strategy={strategy} onStrategyChange={setStrategy} onImport={importDrawing} chatOpen={chatOpen} onChatToggle={() => setChatOpen((value) => !value)}/><div className="flex min-h-0 flex-1"><div className="min-w-0 flex-1"><ProjectCanvas strategy={strategy} backgroundUrl={backgroundUrl} onSnapshotChange={onSnapshotChange} onSelectionChange={onSelectionChange}/></div>{chatOpen ? <AiChat selected={selected} snapshot={snapshot} strategy={strategy}/> : null}</div></div>}</SidebarInset></SidebarProvider>;
}
