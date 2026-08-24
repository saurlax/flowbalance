"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Circle,
  Group,
  Image as KonvaImage,
  Layer,
  Line,
  Rect,
  Stage,
  Text,
} from "react-konva";
import type Konva from "konva";
import { CircleAlert, LocateFixed, ZoomIn, ZoomOut } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import type {
  AnalysisResult,
  CanvasEntity,
  Point,
  RouteEntity,
} from "@/lib/domain";
import { uid } from "@/lib/domain";

export type CanvasTool =
  "select" | "pan" | "facility" | "route" | "gate" | "annotation" | "measure";
const colors = {
  workers: "#0f9d8d",
  vehicles: "#f59e42",
  managers: "#6f72e8",
  emergency: "#e84d68",
} as const;
const flatten = (points: Point[]) => points.flatMap((p) => [p.x, p.y]);

interface Props {
  entities: CanvasEntity[];
  backgroundUrl: string | null;
  selectedId: string | null;
  tool: CanvasTool;
  analysis?: AnalysisResult | null;
  onSelect: (id: string | null) => void;
  onChange: (entities: CanvasEntity[], note: string) => void;
}

export default function ProjectCanvas({
  entities,
  backgroundUrl,
  selectedId,
  tool,
  analysis,
  onSelect,
  onChange,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null),
    stageRef = useRef<Konva.Stage>(null);
  const [size, setSize] = useState({ width: 900, height: 620 }),
    [scale, setScale] = useState(1),
    [position, setPosition] = useState({ x: 0, y: 0 }),
    [background, setBackground] = useState<HTMLImageElement | null>(null),
    [draft, setDraft] = useState<Point[]>([]),
    [measure, setMeasure] = useState<Point[]>([]);
  useEffect(() => {
    if (!containerRef.current) return;
    const observer = new ResizeObserver(([entry]) =>
      setSize({
        width: entry.contentRect.width,
        height: entry.contentRect.height,
      }),
    );
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (!backgroundUrl) return;
    const image = new window.Image();
    image.onload = () => setBackground(image);
    image.src = backgroundUrl;
  }, [backgroundUrl]);
  const selected = entities.find((e) => e.id === selectedId) ?? null;
  const findings = analysis?.conflicts ?? [];
  const pointer = () => {
    const p = stageRef.current?.getPointerPosition();
    return p
      ? { x: (p.x - position.x) / scale, y: (p.y - position.y) / scale }
      : null;
  };
  const canvasClick = (event: Konva.KonvaEventObject<MouseEvent>) => {
    if (event.target !== event.target.getStage()) return;
    const p = pointer();
    if (!p) return;
    if (tool === "select") onSelect(null);
    if (tool === "facility") {
      const next: CanvasEntity = {
        id: uid("facility"),
        kind: "facility",
        name: "新建功能区",
        facilityType: "custom",
        points: [
          p,
          { x: p.x + 120, y: p.y },
          { x: p.x + 120, y: p.y + 80 },
          { x: p.x, y: p.y + 80 },
        ],
      };
      onChange([...entities, next], "新建功能区");
      onSelect(next.id);
    }
    if (tool === "gate") {
      const next: CanvasEntity = {
        id: uid("gate"),
        kind: "gate",
        name: "新建出入口",
        gateKind: "pedestrian",
        point: p,
      };
      onChange([...entities, next], "新建出入口");
      onSelect(next.id);
    }
    if (tool === "annotation") {
      const next: CanvasEntity = {
        id: uid("annotation"),
        kind: "annotation",
        name: "现场标注",
        text: "待确认",
        point: p,
      };
      onChange([...entities, next], "添加标注");
      onSelect(next.id);
    }
    if (tool === "route") setDraft((current) => [...current, p]);
    if (tool === "measure")
      setMeasure((current) => (current.length >= 2 ? [p] : [...current, p]));
  };
  const finishRoute = () => {
    if (draft.length < 2) return;
    const next: RouteEntity = {
      id: uid("route"),
      kind: "route",
      name: "新建人员路线",
      role: "workers",
      points: draft,
      widthMeters: 2,
      speedKph: 4.5,
      capacityPerHour: 600,
      oneWay: false,
      separated: false,
      visibilityMeters: 20,
    };
    onChange([...entities, next], "新建路线");
    setDraft([]);
    onSelect(next.id);
  };
  const moveEntity = (entity: CanvasEntity, dx: number, dy: number) => {
    const next = entities.map((item) =>
      item.id !== entity.id
        ? item
        : "point" in item
          ? { ...item, point: { x: item.point.x + dx, y: item.point.y + dy } }
          : ({
              ...item,
              points: item.points.map((p) => ({ x: p.x + dx, y: p.y + dy })),
            } as CanvasEntity),
    );
    onChange(next, `移动${entity.name}`);
  };
  const zoom = (
    next: number,
    p = { x: size.width / 2, y: size.height / 2 },
  ) => {
    const bounded = Math.max(0.5, Math.min(2.5, next)),
      world = { x: (p.x - position.x) / scale, y: (p.y - position.y) / scale };
    setPosition({ x: p.x - world.x * bounded, y: p.y - world.y * bounded });
    setScale(bounded);
  };
  const measureMeters = useMemo(
    () =>
      measure.length === 2
        ? Math.hypot(measure[1].x - measure[0].x, measure[1].y - measure[0].y)
        : 0,
    [measure],
  );
  return (
    <div
      ref={containerRef}
      className="relative h-full min-h-[520px] w-full overflow-hidden bg-[#e9eeec]"
      data-testid="project-canvas"
    >
      <Stage
        ref={stageRef}
        width={size.width}
        height={size.height}
        x={position.x}
        y={position.y}
        scaleX={scale}
        scaleY={scale}
        draggable={tool === "pan"}
        onDragEnd={(e) => setPosition({ x: e.target.x(), y: e.target.y() })}
        onWheel={(e) => {
          e.evt.preventDefault();
          const p = stageRef.current?.getPointerPosition();
          if (p) zoom(scale * (e.evt.deltaY > 0 ? 0.9 : 1.1), p);
        }}
        onClick={canvasClick}
        onDblClick={finishRoute}
      >
        <Layer listening={false}>
          <Rect
            width={820}
            height={500}
            fill="#fbfcfb"
            shadowColor="#1d332e"
            shadowBlur={18}
            shadowOpacity={0.13}
          />
          {background && (
            <KonvaImage
              image={background}
              width={820}
              height={500}
              opacity={0.5}
            />
          )}
          {!background &&
            Array.from({ length: 38 }).map((_, i) => (
              <Line
                key={`v${i}`}
                points={[i * 22, 0, i * 22, 500]}
                stroke="#e5ece9"
              />
            ))}
          {!background &&
            Array.from({ length: 24 }).map((_, i) => (
              <Line
                key={`h${i}`}
                points={[0, i * 22, 820, i * 22]}
                stroke="#e5ece9"
              />
            ))}
        </Layer>
        <Layer>
          {entities.map((entity) => {
            const active = selectedId === entity.id,
              opacity = entity.hidden ? 0 : 1;
            if (entity.kind === "route")
              return (
                <Line
                  key={entity.id}
                  points={flatten(entity.points)}
                  stroke={colors[entity.role]}
                  strokeWidth={active ? 9 : Math.max(4, entity.widthMeters)}
                  opacity={opacity * (selectedId && !active ? 0.35 : 0.9)}
                  dash={entity.role === "emergency" ? [12, 8] : undefined}
                  lineCap="round"
                  lineJoin="round"
                  hitStrokeWidth={18}
                  onClick={() => tool === "select" && onSelect(entity.id)}
                />
              );
            if ("points" in entity)
              return (
                <Group
                  key={entity.id}
                  draggable={tool === "select"}
                  opacity={opacity}
                  onClick={() => tool === "select" && onSelect(entity.id)}
                  onDragEnd={(e) => {
                    moveEntity(entity, e.target.x(), e.target.y());
                    e.target.position({ x: 0, y: 0 });
                  }}
                >
                  <Line
                    points={flatten(entity.points)}
                    closed
                    fill={
                      entity.kind === "obstacle"
                        ? "#9ba7a3"
                        : active
                          ? "#cfe8e2"
                          : "#dfe9e6"
                    }
                    stroke={active ? "#087f72" : "#9fb5af"}
                    strokeWidth={active ? 2 : 1}
                  />
                  <Text
                    text={entity.name}
                    x={Math.min(...entity.points.map((p) => p.x))}
                    y={Math.min(...entity.points.map((p) => p.y))}
                    width={
                      Math.max(...entity.points.map((p) => p.x)) -
                      Math.min(...entity.points.map((p) => p.x))
                    }
                    height={
                      Math.max(...entity.points.map((p) => p.y)) -
                      Math.min(...entity.points.map((p) => p.y))
                    }
                    align="center"
                    verticalAlign="middle"
                    fontSize={13}
                    fill="#24463e"
                  />
                </Group>
              );
            const p = entity.point;
            return (
              <Group
                key={entity.id}
                x={p.x}
                y={p.y}
                draggable={tool === "select"}
                onClick={() => tool === "select" && onSelect(entity.id)}
                onDragEnd={(e) => {
                  moveEntity(entity, e.target.x() - p.x, e.target.y() - p.y);
                }}
              >
                <Circle
                  radius={active ? 11 : 8}
                  fill={
                    entity.kind === "finding"
                      ? "#e84d68"
                      : entity.kind === "gate"
                        ? "#174f46"
                        : "#fff"
                  }
                  stroke="#fff"
                  strokeWidth={2}
                />
                <Text
                  text={
                    entity.kind === "annotation" ? entity.text : entity.name
                  }
                  x={12}
                  y={-8}
                  fontSize={11}
                  fill="#29443e"
                />
              </Group>
            );
          })}
          {draft.length > 0 && (
            <Line
              points={flatten(draft)}
              stroke="#0f9d8d"
              strokeWidth={4}
              dash={[8, 6]}
            />
          )}
          {measure.length > 0 && (
            <Line
              points={flatten(measure)}
              stroke="#172f2a"
              strokeWidth={2}
              dash={[5, 4]}
            />
          )}
          {findings.map((f) => (
            <Group key={f.id} x={f.point.x} y={f.point.y}>
              <Circle
                radius={14}
                fill="white"
                stroke="#e84d68"
                strokeWidth={3}
              />
              <Text
                text="!"
                x={-7}
                y={-10}
                width={14}
                align="center"
                fill="#e84d68"
                fontSize={18}
                fontStyle="bold"
              />
            </Group>
          ))}
        </Layer>
      </Stage>
      <div className="absolute right-3 top-3 flex gap-2">
        <Badge variant="secondary">可复算画布</Badge>
        <Badge
          variant={findings.length ? "destructive" : "default"}
          data-testid="canvas-findings"
        >
          <CircleAlert className="mr-1 size-3" />
          {findings.length ? `${findings.length} 处冲突` : "无时空冲突"}
        </Badge>
      </div>
      {draft.length > 0 && (
        <div className="absolute left-1/2 top-3 -translate-x-1/2 rounded-lg border bg-background px-3 py-2 text-xs shadow">
          单击添加节点，双击完成路线 · {draft.length} 个节点
        </div>
      )}
      {measure.length === 2 && (
        <div className="absolute left-1/2 top-3 -translate-x-1/2 rounded-lg border bg-background px-3 py-2 text-xs shadow">
          像素距离 {measureMeters.toFixed(1)}，请以图纸校准比例换算
        </div>
      )}
      <div className="absolute bottom-3 left-3 flex items-center gap-1 rounded-xl border bg-background/95 p-1 shadow-sm">
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={() => zoom(scale * 0.9)}
          aria-label="缩小"
        >
          <ZoomOut />
        </Button>
        <span className="w-12 text-center text-xs text-muted-foreground">
          {Math.round(scale * 100)}%
        </span>
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={() => zoom(scale * 1.1)}
          aria-label="放大"
        >
          <ZoomIn />
        </Button>
        <Separator orientation="vertical" className="mx-1 h-5" />
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={() => {
            setScale(1);
            setPosition({
              x: Math.max(0, (size.width - 820) / 2),
              y: Math.max(0, (size.height - 500) / 2),
            });
          }}
          aria-label="适应画布"
        >
          <LocateFixed />
        </Button>
      </div>
      {selected && (
        <div className="absolute bottom-3 right-3 max-w-72 rounded-xl border bg-background/95 px-3 py-2 text-sm shadow">
          <div className="font-medium">{selected.name}</div>
          <p className="mt-1 text-xs text-muted-foreground">
            {selected.kind} · 已同步到属性与 AI 上下文
          </p>
        </div>
      )}
    </div>
  );
}
