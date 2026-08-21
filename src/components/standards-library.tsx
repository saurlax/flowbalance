"use client";

import { FormEvent, useState } from "react";
import { BookOpenCheck, FileText, Plus, Search, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";

interface StandardRule {
  id: string;
  title: string;
  clause: string;
  source: string;
  scope: string;
  status: "active" | "draft";
  custom: boolean;
}

const builtInRules: StandardRule[] = [
  { id: "rule-fire-width", title: "消防车道净宽", clause: "消防车道净宽度不应小于 4.0m。", source: "GB 50016 · 7.1.8", scope: "消防通道", status: "active", custom: false },
  { id: "rule-crossing", title: "施工现场人车分流", clause: "主要人行通道与车辆运输路线应采取分隔措施。", source: "企业安全标准 · 3.2", scope: "施工总平面", status: "active", custom: false },
  { id: "rule-exit", title: "应急出口可达性", clause: "作业区至应急出口的路径应连续、明确且无遮挡。", source: "项目模板 · E-04", scope: "应急疏散", status: "draft", custom: false },
];

export default function StandardsLibrary() {
  const [rules, setRules] = useState(builtInRules);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [clause, setClause] = useState("");
  const [source, setSource] = useState("");
  const filtered = rules.filter((rule) => `${rule.title}${rule.clause}${rule.source}`.toLowerCase().includes(query.toLowerCase()));

  const createRule = (event: FormEvent) => {
    event.preventDefault();
    if (!title.trim() || !clause.trim()) return;
    setRules((current) => [{ id: crypto.randomUUID(), title: title.trim(), clause: clause.trim(), source: source.trim() || "企业自定义", scope: "施工总平面", status: "draft", custom: true }, ...current]);
    setTitle(""); setClause(""); setSource(""); setOpen(false);
  };

  return <main className="flex-1 overflow-auto bg-muted/30 p-6">
    <div className="mx-auto max-w-6xl">
      <div className="flex flex-wrap items-end justify-between gap-4"><div><div className="mb-2 flex items-center gap-2 text-sm text-muted-foreground"><BookOpenCheck className="size-4"/>组织级能力</div><h1 className="text-2xl font-semibold">规范库</h1><p className="mt-1 text-sm text-muted-foreground">集中维护系统、企业与自定义规范；项目绑定固定版本快照。</p></div><Button onClick={() => setOpen(true)}><Plus/>新建自定义规范</Button></div>
      <div className="mt-6 flex max-w-md items-center gap-2 rounded-lg border bg-background px-3"><Search className="size-4 text-muted-foreground"/><Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="搜索条款、来源或适用范围" className="border-0 px-0 shadow-none focus-visible:ring-0" aria-label="搜索规范"/></div>
      <div className="mt-5 grid gap-3">{filtered.map((rule) => <Card key={rule.id}><CardHeader className="gap-3 sm:flex-row sm:items-start sm:justify-between"><div><CardTitle className="flex items-center gap-2 text-base"><ShieldCheck className="size-4 text-emerald-600"/>{rule.title}{rule.custom ? <Badge variant="secondary">自定义</Badge> : null}</CardTitle><CardDescription className="mt-1">{rule.source} · 适用于 {rule.scope}</CardDescription></div><Badge variant={rule.status === "active" ? "default" : "outline"}>{rule.status === "active" ? "已启用" : "草稿"}</Badge></CardHeader><CardContent><div className="flex gap-3 rounded-lg bg-muted/60 p-3 text-sm leading-6"><FileText className="mt-1 size-4 shrink-0 text-muted-foreground"/><span>{rule.clause}</span></div></CardContent></Card>)}</div>
    </div>
    <Sheet open={open} onOpenChange={setOpen}><SheetContent><form onSubmit={createRule} className="flex h-full flex-col"><SheetHeader><SheetTitle>新建自定义规范</SheetTitle><SheetDescription>先保存为草稿，审核并结构化后再绑定到项目。</SheetDescription></SheetHeader><div className="space-y-4 px-4"><label className="grid gap-2 text-sm font-medium">规范名称<Input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="例如：材料车辆限速"/></label><label className="grid gap-2 text-sm font-medium">条款内容<Textarea value={clause} onChange={(event) => setClause(event.target.value)} placeholder="输入可核验的规范条款" rows={6}/></label><label className="grid gap-2 text-sm font-medium">来源<Input value={source} onChange={(event) => setSource(event.target.value)} placeholder="标准编号、文件名或企业制度"/></label></div><SheetFooter><Button type="submit" disabled={!title.trim() || !clause.trim()}>保存草稿</Button><Button type="button" variant="outline" onClick={() => setOpen(false)}>取消</Button></SheetFooter></form></SheetContent></Sheet>
  </main>;
}
