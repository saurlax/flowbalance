import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import { convertToModelMessages, createUIMessageStreamResponse, streamText, type UIMessage } from "ai";

export const maxDuration = 30;

export async function POST(request: Request) {
  const apiKey = process.env.OPENAI_COMPAT_API_KEY;
  const baseURL = process.env.OPENAI_COMPAT_BASE_URL;
  const modelId = process.env.OPENAI_COMPAT_MODEL;
  if (!apiKey || !baseURL || !modelId) return Response.json({ error: "AI 服务尚未配置，请根据 .env.example 设置 OPENAI_COMPAT_* 环境变量。" }, { status: 503 });
  const { messages, project, strategy, metrics, canvas } = await request.json() as { messages: UIMessage[]; project?: Record<string, unknown>; strategy?: string; metrics?: Record<string, unknown>; canvas?: Record<string, unknown> };
  const provider = createOpenAICompatible({ name: "flowbalance-openai-compatible", apiKey, baseURL: baseURL.replace(/\/$/, "") });
  const result = streamText({ model: provider.chatModel(modelId), system: `你是 FlowBalance 空间协同助手。使用简洁、专业的中文，只依据提供的项目、画布与分析数据回答。你可以提出具体、可执行的画布修改建议，但不得声称已经修改画布；任何修改都必须由用户预览和确认。不确定的信息必须明确标注需要人工确认。项目：${JSON.stringify(project ?? {})}。当前策略：${strategy ?? "未知"}。指标：${JSON.stringify(metrics ?? {})}。画布快照：${JSON.stringify(canvas ?? {})}`, messages: await convertToModelMessages(messages) });
  return createUIMessageStreamResponse({ stream: result.toUIMessageStream({ originalMessages: messages }) });
}
