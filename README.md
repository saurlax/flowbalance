# FlowBalance

建筑空间多角色流线智能参谋。当前 MVP 使用施工总平面作为示例，对施工人员、物料车辆、管理人员和应急救援四类流线进行可视化比较，并提供可追溯的量化指标与智能体建议。

## 本地运行

```bash
npm install
npm run dev
```

打开 [http://localhost:3000](http://localhost:3000)。

## 验证

```bash
npm run lint
npm run test
npm run test:e2e
npm run build
```

首次运行端到端测试前，需要安装 Playwright Chromium：

```bash
npx playwright install chromium
```

## 当前能力

- 四类角色流线的显隐控制
- 综合平衡、人车分流、应急优先三种策略切换
- 距离、冲突点、应急到达时间和年度节省工时指标
- 智能参谋解释、证据不足提示和问答记录
- Vitest 组件/逻辑测试与 Playwright 端到端测试
