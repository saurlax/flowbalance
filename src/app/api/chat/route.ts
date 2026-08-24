import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import {
  convertToModelMessages,
  createUIMessageStreamResponse,
  streamText,
  type UIMessage,
} from "ai";

export const maxDuration = 30;

export async function POST(request: Request) {
  const apiKey = process.env.OPENAI_COMPAT_API_KEY;
  const baseURL = process.env.OPENAI_COMPAT_BASE_URL;
  const modelId = process.env.OPENAI_COMPAT_MODEL;
  if (!apiKey || !baseURL || !modelId)
    return Response.json(
      {
        error:
          "AI 服务尚未配置，请根据 .env.example 设置 OPENAI_COMPAT_* 环境变量。",
      },
      { status: 503 },
    );
  const length = Number(request.headers.get("content-length") ?? 0);
  if (length > 1_000_000)
    return Response.json(
      { error: "请求上下文超过 1MB 限制。" },
      { status: 413 },
    );
  let body: {
    messages?: UIMessage[];
    project?: Record<string, unknown>;
    phase?: Record<string, unknown>;
    canvasVersion?: Record<string, unknown>;
    analysis?: Record<string, unknown>;
    selected?: Record<string, unknown>;
  };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "请求 JSON 无效。" }, { status: 400 });
  }
  const {
    messages = [],
    project,
    phase,
    canvasVersion,
    analysis,
    selected,
  } = body;
  if (!Array.isArray(messages) || messages.length > 60)
    return Response.json({ error: "消息历史无效或过长。" }, { status: 400 });
  const provider = createOpenAICompatible({
    name: "flowbalance-openai-compatible",
    apiKey,
    baseURL: baseURL.replace(/\/$/, ""),
  });
  const result = streamText({
    model: provider.chatModel(modelId),
    system: `你是 FlowBalance 施工总平面流线参谋。使用简洁、专业的中文，只依据提供的确定性分析和规范证据回答。不得自行计算或捏造距离、时间、冲突和法规阈值；不得声称已经修改画布或给出最终合规结论。不确定信息必须要求人工确认。项目：${JSON.stringify(project ?? {})}。阶段：${JSON.stringify(phase ?? {})}。画布版本：${JSON.stringify(canvasVersion ?? {})}。冻结分析：${JSON.stringify(analysis ?? {})}。当前选区：${JSON.stringify(selected ?? {})}`,
    messages: await convertToModelMessages(messages),
  });
  return createUIMessageStreamResponse({
    stream: result.toUIMessageStream({ originalMessages: messages }),
  });
}
