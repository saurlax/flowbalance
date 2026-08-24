# FlowBalance 功能规格

本文档集描述 FlowBalance Pro 单机版的产品行为、数据规则、AI 接口和验收标准。2026-08 版本已从固定演示指标升级为图纸校准、阶段版本、确定性分析、规则证据、AI Patch 与冻结报告闭环。

## 文档索引

| 文档 | 内容 |
| --- | --- |
| [01-product-overview.md](./01-product-overview.md) | 产品定位、用户、范围与核心流程 |
| [02-workspace.md](./02-workspace.md) | 侧边栏、主工作区、场景配置和响应式行为 |
| [03-flow-analysis.md](./03-flow-analysis.md) | 角色、策略、指标及决策摘要规则 |
| [04-ai-advisor.md](./04-ai-advisor.md) | AI 对话、OpenAI-compatible 接入及异常处理 |
| [05-configuration.md](./05-configuration.md) | 环境变量、本地运行和安全要求 |
| [06-acceptance-criteria.md](./06-acceptance-criteria.md) | 功能验收标准与测试覆盖 |
| [07-canvas-collaboration.md](./07-canvas-collaboration.md) | Canvas 数据模型、编辑能力与人机协同协议 |
| [08-standards-and-reports.md](./08-standards-and-reports.md) | 规范库、项目规范检查与报告归属 |

## 规格约定

- “必须”表示发布所需的强制行为。
- “应当”表示推荐行为，受运行环境影响时可以降级。
- 业务数据以浏览器 IndexedDB 为本机事实来源。
- 指标必须来自冻结输入和 `flow-engine-1.0.0`，不得使用静态策略档案。
- 合规状态仅代表辅助校核结果，最终责任属于有资质工程人员。
