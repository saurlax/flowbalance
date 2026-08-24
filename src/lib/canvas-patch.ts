import type { CanvasEntity, CanvasPatch, Point } from "@/lib/domain";

const allowedKeys = new Set([
  "name",
  "widthMeters",
  "speedKph",
  "capacityPerHour",
  "oneWay",
  "separated",
  "visibilityMeters",
  "closed",
  "status",
  "severity",
]);
const inBounds = (p: Point) =>
  Number.isFinite(p.x) &&
  Number.isFinite(p.y) &&
  p.x >= -10000 &&
  p.y >= -10000 &&
  p.x <= 10000 &&
  p.y <= 10000;

export function validatePatch(patch: CanvasPatch, entities: CanvasEntity[]) {
  const errors: string[] = [];
  if (!patch.title.trim() || !patch.rationale.trim())
    errors.push("建议缺少标题或理由");
  if (patch.operations.length > 25) errors.push("单次建议不能超过 25 个操作");
  const ids = new Set(entities.map((e) => e.id));
  for (const op of patch.operations) {
    if ("entityId" in op && !ids.has(op.entityId))
      errors.push(`实体不存在：${op.entityId}`);
    if (op.type === "move" && !inBounds({ x: op.x, y: op.y }))
      errors.push(`移动坐标越界：${op.entityId}`);
    if (
      op.type === "replace-route" &&
      (op.points.length < 2 || op.points.some((p) => !inBounds(p)))
    )
      errors.push(`路线点无效：${op.entityId}`);
    if (
      op.type === "create" &&
      (ids.has(op.entity.id) ||
        ("point" in op.entity && !inBounds(op.entity.point)))
    )
      errors.push(`新实体无效：${op.entity.id}`);
    if (op.type === "update-property" && !allowedKeys.has(op.key))
      errors.push(`不允许修改属性：${op.key}`);
  }
  return errors;
}

export function applyCanvasPatch(entities: CanvasEntity[], patch: CanvasPatch) {
  const errors = validatePatch(patch, entities);
  if (errors.length) throw new Error(errors.join("；"));
  let next = structuredClone(entities);
  for (const op of patch.operations) {
    if (op.type === "delete") next = next.filter((e) => e.id !== op.entityId);
    else if (op.type === "create") next.push(structuredClone(op.entity));
    else
      next = next.map((entity) => {
        if (entity.id !== op.entityId) return entity;
        if (op.type === "move") {
          if ("point" in entity)
            return { ...entity, point: { x: op.x, y: op.y } } as CanvasEntity;
          if ("points" in entity) {
            const dx = op.x - entity.points[0].x,
              dy = op.y - entity.points[0].y;
            return {
              ...entity,
              points: entity.points.map((p) => ({ x: p.x + dx, y: p.y + dy })),
            } as CanvasEntity;
          }
        }
        if (op.type === "replace-route" && entity.kind === "route")
          return { ...entity, points: structuredClone(op.points) };
        if (op.type === "update-property")
          return { ...entity, [op.key]: op.value } as CanvasEntity;
        return entity;
      });
  }
  return next;
}
