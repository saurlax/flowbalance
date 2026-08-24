# Canvas 与人机协同规格

## 1. 核心界面

项目默认视图必须是中央 Canvas 与右侧 AI 对话。场景说明、指标卡和静态决策摘要不得永久占据主工作区；分析结果应表现为画布对象、浮动状态或按需展开的面板。

## 2. Canvas 图层

Canvas 当前包含：

- 底图层：用户导入的图片图纸。
- 网格层：为空白或图片底图提供空间参照。
- 区域层：生活区、材料堆场、办公区、加工区和核心作业区。
- 路线层：施工人员、物料车辆、管理巡检和应急救援路线。
- 问题层：人车交叉等分析结果。
- 选区层：当前选中对象及上下文提示。

## 3. 当前交互

- 选择工具可以选中区域、路线和问题。
- 区域对象可以拖动，拖动结果进入最新画布快照。
- 平移工具可以拖动画布视口。
- 鼠标滚轮和缩放按钮可以缩放画布。
- “适应画布”恢复 100% 并将图纸置于可视区域。
- 用户可以导入本地图片作为底图；文件只存在当前浏览器会话。
- 切换分析策略会更新路线和问题图层。

区域、路线、出入口和标注工具均已具备新建流程；对象属性修改、复制、删除和撤销会创建或恢复不可变画布版本。

## 4. AI 上下文

每次对话请求必须携带：

- 项目 ID、名称和图纸版本。
- 当前分析策略及指标。
- 画布实体快照。
- 当前选中实体。

用户选择对象后，AI 面板应展示选区入口。点击后发送一条明确引用实体名称的分析请求。

## 5. 修改协议

AI 不得直接修改正式画布。可执行建议采用白名单 Patch：

```ts
type CanvasPatch = {
  id: string;
  rationale: string;
  operations: Array<
    | { type: "move"; entityId: string; x: number; y: number }
    | { type: "replace-route"; entityId: string; points: number[] }
    | { type: "create-finding"; finding: CanvasFinding }
    | { type: "update-property"; entityId: string; key: string; value: unknown }
  >;
};
```

执行顺序必须是“生成建议 → 预览差异 → 用户确认 → 写入新版本”。每次应用必须支持撤销，并记录建议内容、确认人和时间。

## 6. MCP Apps 边界

FlowBalance 自身的核心 Canvas 使用原生 React Canvas 实现，不通过 MCP iframe。MCP Apps 用于把项目审阅、问题确认或轻量画布视图嵌入支持 MCP Apps 的外部 AI Host。对外 MCP 工具和 UI Resource 不得成为内部项目编辑器的唯一访问路径。
