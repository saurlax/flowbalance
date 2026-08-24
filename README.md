# FlowBalance

专业单机施工总平面流线决策平台。图纸、施工阶段、画布版本、分析记录、规范快照和报告保存在浏览器 IndexedDB；确定性引擎负责可复算指标，AI 负责基于证据的建议与受控 Patch。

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

## 当前能力

- 本机项目、模板、应用设置和施工阶段版本化
- 图片与 PDF 页导入、比例尺校准和版本化图纸
- 功能区、出入口、路线和标注的专业 Canvas 编辑
- OD/时段、路径、距离、容量、人车冲突与应急分析
- 中国施工现场规则包、自定义规范与证据状态
- AI 结构化诊断、Patch 预览/确认和画布版本追溯
- 冻结分析记录、规范快照和打印/另存 PDF 报告

## 数据与 AI 边界

- 数据仅保存在当前浏览器；清除站点数据会造成丢失。
- 未校准图纸不能生成正式分析。
- AI 需要 `.env.local` 中的 OpenAI-compatible 配置；密钥不进入浏览器。
- 系统结果属于辅助校核，不替代有资质工程人员的审查和签章。
