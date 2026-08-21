"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Circle, Group, Image as KonvaImage, Layer, Line, Rect, Stage, Text } from "react-konva";
import type Konva from "konva";
import { CircleAlert, Hand, LocateFixed, MapPin, MousePointer2, Route as RouteIcon, Scan, SquareDashed, ZoomIn, ZoomOut } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { createRoutes, initialFindings, initialZones, type CanvasEntity, type CanvasSnapshot, type CanvasTool, type CanvasZone } from "@/lib/canvas-model";
import type { FlowRole, StrategyId } from "@/lib/flow-analysis";

const colors: Record<FlowRole, string> = { workers: "#12a594", vehicles: "#f39a3f", managers: "#6f72e8", emergency: "#e64f66" };

interface ProjectCanvasProps {
  strategy: StrategyId;
  backgroundUrl: string | null;
  onSnapshotChange: (snapshot: CanvasSnapshot) => void;
  onSelectionChange: (entity: CanvasEntity | null) => void;
}

export default function ProjectCanvas({ strategy, backgroundUrl, onSnapshotChange, onSelectionChange }: ProjectCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<Konva.Stage>(null);
  const [size, setSize] = useState({ width: 900, height: 680 });
  const [tool, setTool] = useState<CanvasTool>("select");
  const [scale, setScale] = useState(1);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [zones, setZones] = useState(initialZones);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [background, setBackground] = useState<HTMLImageElement | null>(null);
  const routes = useMemo(() => createRoutes(strategy), [strategy]);
  const findings = useMemo(() => strategy === "separated" ? [] : initialFindings, [strategy]);
  const entities = useMemo<CanvasEntity[]>(() => [...zones, ...routes, ...findings], [zones, routes, findings]);
  const selected = entities.find((entity) => entity.id === selectedId) ?? null;

  useEffect(() => {
    if (!containerRef.current) return;
    const observer = new ResizeObserver(([entry]) => setSize({ width: entry.contentRect.width, height: entry.contentRect.height }));
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!backgroundUrl) return;
    const image = new window.Image();
    image.onload = () => setBackground(image);
    image.src = backgroundUrl;
  }, [backgroundUrl]);

  useEffect(() => {
    onSelectionChange(selected);
    onSnapshotChange({ projectId: "project-shenzhen-bay", drawingVersion: "V2.4", strategy, selectedEntity: selected, entities });
  }, [entities, onSelectionChange, onSnapshotChange, selected, strategy]);

  const select = (entity: CanvasEntity | null) => {
    if (tool !== "select") return;
    setSelectedId(entity?.id ?? null);
  };

  const updateZone = (id: string, patch: Partial<CanvasZone>) => setZones((current) => current.map((zone) => zone.id === id ? { ...zone, ...patch } : zone));

  const zoom = (nextScale: number, pointer = { x: size.width / 2, y: size.height / 2 }) => {
    const bounded = Math.max(0.5, Math.min(2.5, nextScale));
    const world = { x: (pointer.x - position.x) / scale, y: (pointer.y - position.y) / scale };
    setPosition({ x: pointer.x - world.x * bounded, y: pointer.y - world.y * bounded });
    setScale(bounded);
  };

  const resetView = () => { setScale(1); setPosition({ x: Math.max(0, (size.width - 820) / 2), y: Math.max(0, (size.height - 500) / 2) }); };

  const tools: Array<[CanvasTool, typeof MousePointer2, string]> = [["select",MousePointer2,"选择"],["pan",Hand,"平移"],["zone",SquareDashed,"区域"],["route",RouteIcon,"路线"],["annotation",MapPin,"标注"]];

  return <div ref={containerRef} className="relative h-full min-h-[560px] w-full overflow-hidden bg-[#eef1ef]" data-testid="project-canvas">
    <Stage ref={stageRef} width={size.width} height={size.height} scaleX={scale} scaleY={scale} x={position.x} y={position.y} draggable={tool === "pan"} onDragEnd={(event) => setPosition({x:event.target.x(),y:event.target.y()})} onWheel={(event) => { event.evt.preventDefault(); const pointer = stageRef.current?.getPointerPosition(); if (pointer) zoom(scale * (event.evt.deltaY > 0 ? 0.9 : 1.1), pointer); }} onClick={(event) => { if (event.target === event.target.getStage()) select(null); }}>
      <Layer listening={false}><Rect width={820} height={500} fill="#f9fbfa" shadowColor="#1f2d2a" shadowBlur={18} shadowOpacity={0.12}/>{backgroundUrl && background ? <KonvaImage image={background} width={820} height={500} opacity={0.48}/> : null}{Array.from({length:38}).map((_,index) => <Line key={`v-${index}`} points={[index*22,0,index*22,500]} stroke="#e6ecea" strokeWidth={1}/>)}{Array.from({length:24}).map((_,index) => <Line key={`h-${index}`} points={[0,index*22,820,index*22]} stroke="#e6ecea" strokeWidth={1}/>)}</Layer>
      <Layer>
        {zones.map((zone) => <Group key={zone.id} x={zone.x} y={zone.y} draggable={tool === "select"} onClick={() => select(zone)} onTap={() => select(zone)} onDragEnd={(event) => updateZone(zone.id,{x:event.target.x(),y:event.target.y()})}><Rect width={zone.width} height={zone.height} cornerRadius={10} fill={selectedId === zone.id ? "#d8eee9" : "#e3ebe8"} stroke={selectedId === zone.id ? "#0c8f80" : "#aec0bb"} strokeWidth={selectedId === zone.id ? 2 : 1}/><Text text={zone.name} width={zone.width} height={zone.height} align="center" verticalAlign="middle" fill="#29443e" fontSize={14} fontStyle="bold"/></Group>)}
      </Layer>
      <Layer>
        {routes.map((route) => <Line key={route.id} points={route.points} stroke={colors[route.role]} strokeWidth={selectedId === route.id ? 9 : 6} opacity={selectedId && selectedId !== route.id ? 0.35 : 0.9} tension={0.32} lineCap="round" lineJoin="round" dash={route.role === "emergency" ? [12,8] : undefined} hitStrokeWidth={18} onClick={() => select(route)} onTap={() => select(route)}/>)}
        {findings.map((finding) => <Group key={finding.id} x={finding.x} y={finding.y} onClick={() => select(finding)} onTap={() => select(finding)}><Circle radius={selectedId === finding.id ? 18 : 15} fill="white" stroke="#e64f66" strokeWidth={3}/><Text text="!" x={-8} y={-10} width={16} align="center" fill="#e64f66" fontSize={18} fontStyle="bold"/></Group>)}
      </Layer>
    </Stage>

    <div className="absolute left-3 top-3 flex items-center gap-1 rounded-xl border bg-background/95 p-1 shadow-sm backdrop-blur">{tools.map(([id,Icon,label],index) => <div key={id} className="flex items-center">{index === 2 ? <Separator orientation="vertical" className="mx-1 h-6"/> : null}<Tooltip><TooltipTrigger render={<Button variant={tool === id ? "secondary" : "ghost"} size="icon-sm" onClick={() => setTool(id)} aria-label={label}/>}><Icon/></TooltipTrigger><TooltipContent>{label}</TooltipContent></Tooltip></div>)}</div>
    <div className="absolute right-3 top-3 flex items-center gap-2"><Badge variant="secondary" className="shadow-sm"><Scan className="mr-1 size-3"/>图纸 V2.4</Badge>{findings.length ? <Badge variant="destructive" data-testid="canvas-findings"><CircleAlert className="mr-1 size-3"/>{findings.length} 个问题</Badge> : <Badge className="bg-emerald-600" data-testid="canvas-findings">无交叉冲突</Badge>}</div>
    <div className="absolute bottom-3 left-3 flex items-center gap-1 rounded-xl border bg-background/95 p-1 shadow-sm"><Button variant="ghost" size="icon-sm" onClick={() => zoom(scale * 0.9)} aria-label="缩小"><ZoomOut/></Button><span className="w-12 text-center text-xs text-muted-foreground">{Math.round(scale*100)}%</span><Button variant="ghost" size="icon-sm" onClick={() => zoom(scale * 1.1)} aria-label="放大"><ZoomIn/></Button><Separator orientation="vertical" className="mx-1 h-5"/><Button variant="ghost" size="icon-sm" onClick={resetView} aria-label="适应画布"><LocateFixed/></Button></div>
    {selected ? <div className={cn("absolute bottom-3 right-3 max-w-72 rounded-xl border bg-background/95 px-3 py-2 text-sm shadow-sm backdrop-blur")}><div className="flex items-center gap-2"><Badge variant="outline">{selected.type === "zone" ? "区域" : selected.type === "route" ? "路线" : "问题"}</Badge><span className="font-medium">{selected.name}</span></div><p className="mt-1 text-xs text-muted-foreground">已同步到 AI 上下文，可直接询问或要求调整。</p></div> : null}
  </div>;
}
