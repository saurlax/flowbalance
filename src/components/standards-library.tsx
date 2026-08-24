"use client";

import { FormEvent, useMemo, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import {
  BookOpenCheck,
  ExternalLink,
  FileText,
  Plus,
  Search,
  ShieldCheck,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { getDb } from "@/lib/database";
import { uid } from "@/lib/domain";

export default function StandardsLibrary() {
  const editionQuery = useLiveQuery(() => getDb().standards.toArray(), []);
  const editions = useMemo(() => editionQuery ?? [], [editionQuery]);
  const [query, setQuery] = useState(""),
    [open, setOpen] = useState(false),
    [title, setTitle] = useState(""),
    [clause, setClause] = useState(""),
    [source, setSource] = useState("");
  const rules = useMemo(
    () =>
      editions
        .flatMap((e) => e.rules)
        .filter((r) =>
          `${r.title}${r.text}${r.source}${r.scope}`
            .toLowerCase()
            .includes(query.toLowerCase()),
        ),
    [editions, query],
  );
  const create = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !clause.trim()) return;
    let edition = await getDb().standards.get("enterprise-local");
    if (!edition)
      edition = {
        id: "enterprise-local",
        name: "本机企业规则包",
        version: "草稿",
        effectiveDate: new Date().toISOString().slice(0, 10),
        jurisdiction: "enterprise",
        rules: [],
      };
    edition = {
      ...edition,
      rules: [
        {
          id: uid("rule"),
          editionId: edition.id,
          title: title.trim(),
          source: source.trim() || "企业自定义",
          clause: "自定义",
          text: clause.trim(),
          scope: "施工总平面",
          status: "draft",
          checkType: "manual",
          custom: true,
          version: 1,
        },
        ...edition.rules,
      ],
    };
    await getDb().standards.put(edition);
    setTitle("");
    setClause("");
    setSource("");
    setOpen(false);
  };
  const toggle = async (ruleId: string) => {
    for (const edition of editions) {
      const rule = edition.rules.find((r) => r.id === ruleId);
      if (!rule) continue;
      await getDb().standards.put({
        ...edition,
        rules: edition.rules.map((r) =>
          r.id === ruleId
            ? { ...r, status: r.status === "active" ? "inactive" : "active" }
            : r,
        ),
      });
    }
  };
  return (
    <main className="flex-1 overflow-auto bg-[#f4f7f5] p-6">
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="mb-2 flex items-center gap-2 text-sm text-muted-foreground">
              <BookOpenCheck className="size-4" />
              版本化规则与证据
            </div>
            <h1 className="text-2xl font-semibold">规范库</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              内置规则只自动判断可由几何证明的内容；其余进入人工确认。
            </p>
          </div>
          <Button onClick={() => setOpen(true)}>
            <Plus />
            新建企业规则
          </Button>
        </div>
        <div className="mt-6 flex max-w-md items-center gap-2 rounded-lg border bg-background px-3">
          <Search className="size-4 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜索条款、来源或适用范围"
            className="border-0 px-0 shadow-none focus-visible:ring-0"
            aria-label="搜索规范"
          />
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {editions.map((e) => (
            <Badge key={e.id} variant="outline">
              {e.name} · {e.version} · {e.effectiveDate}
            </Badge>
          ))}
        </div>
        <div className="mt-5 grid gap-3">
          {rules.map((rule) => (
            <Card key={rule.id}>
              <CardHeader className="gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <ShieldCheck className="size-4 text-emerald-600" />
                    {rule.title}
                    {rule.custom ? (
                      <Badge variant="secondary">自定义</Badge>
                    ) : null}
                  </CardTitle>
                  <CardDescription className="mt-1">
                    {rule.source} · {rule.clause} · {rule.scope} · v
                    {rule.version}
                  </CardDescription>
                </div>
                <div className="flex gap-2">
                  <Badge
                    variant={rule.status === "active" ? "default" : "outline"}
                  >
                    {rule.status === "active"
                      ? "已启用"
                      : rule.status === "draft"
                        ? "草稿"
                        : "已停用"}
                  </Badge>
                  {rule.custom && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => toggle(rule.id)}
                    >
                      {rule.status === "active" ? "停用" : "发布启用"}
                    </Button>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex gap-3 rounded-lg bg-muted/60 p-3 text-sm leading-6">
                  <FileText className="mt-1 size-4 shrink-0 text-muted-foreground" />
                  <span>{rule.text}</span>
                  {rule.sourceUrl && (
                    <a
                      href={rule.sourceUrl}
                      target="_blank"
                      rel="noreferrer"
                      aria-label="查看规范来源"
                    >
                      <ExternalLink className="size-4" />
                    </a>
                  )}
                </div>
                <p className="mt-2 text-xs text-muted-foreground">
                  检查类型：
                  {rule.checkType === "geometry"
                    ? "自动几何证据"
                    : rule.checkType === "workflow"
                      ? "流程证据"
                      : "人工确认"}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent>
          <form onSubmit={create} className="flex h-full flex-col">
            <SheetHeader>
              <SheetTitle>新建企业规则</SheetTitle>
              <SheetDescription>
                先保存草稿，人工复核后发布为新版本。
              </SheetDescription>
            </SheetHeader>
            <div className="space-y-4 px-4">
              <label className="grid gap-2 text-sm font-medium">
                规则名称
                <Input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </label>
              <label className="grid gap-2 text-sm font-medium">
                规则内容
                <Textarea
                  value={clause}
                  onChange={(e) => setClause(e.target.value)}
                  rows={6}
                />
              </label>
              <label className="grid gap-2 text-sm font-medium">
                来源
                <Input
                  value={source}
                  onChange={(e) => setSource(e.target.value)}
                />
              </label>
            </div>
            <SheetFooter>
              <Button type="submit" disabled={!title.trim() || !clause.trim()}>
                保存草稿
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => setOpen(false)}
              >
                取消
              </Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>
    </main>
  );
}
