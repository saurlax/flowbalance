# FlowBalance 功能规格

本文档集描述 FlowBalance MVP 当前已经实现的产品行为、数据规则、AI 接口和验收标准。文档以当前代码为准；尚未实现的能力会明确标记为“后续规划”，避免把设想当成现状。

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
- “后续规划”不属于当前 MVP 验收范围。
- 指标值目前来自静态策略档案，不代表真实图纸计算结果。
