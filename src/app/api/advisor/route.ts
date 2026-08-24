import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import { generateText } from "ai";
import { z } from "zod";

export const maxDuration = 30;
const point = z.object({
  x: z.number().finite().min(-10000).max(10000),
  y: z.number().finite().min(-10000).max(10000),
});
const operation = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("move"),
    entityId: z.string(),
    x: z.number(),
    y: z.number(),
  }),
  z.object({ type: z.literal("delete"), entityId: z.string() }),
  z.object({
    type: z.literal("replace-route"),
    entityId: z.string(),
    points: z.array(point).min(2).max(100),
  }),
  z.object({
    type: z.literal("update-property"),
    entityId: z.string(),
    key: z.enum([
      "name",
      "widthMeters",
      "speedKph",
      "capacityPerHour",
      "oneWay",
      "separated",
      "visibilityMeters",
      "closed",
    ]),
    value: z.unknown(),
  }),
]);
const patchSchema = z.object({
  id: z.string(),
  title: z.string(),
  rationale: z.string(),
  evidence: z.array(z.string()),
  operations: z.array(operation).max(25),
});
const responseEnvelopeSchema = z.object({
  diagnosis: z.string().min(1),
  evidence: z.array(z.string()).max(20),
  assumptions: z.array(z.string()).max(20),
  patch: z.unknown().optional(),
});

function provider() {
  const apiKey = process.env.OPENAI_COMPAT_API_KEY,
    baseURL = process.env.OPENAI_COMPAT_BASE_URL,
    modelId = process.env.OPENAI_COMPAT_MODEL;
  if (!apiKey || !baseURL || !modelId) return null;
  const client = createOpenAICompatible({
    name: "flowbalance-openai-compatible",
    apiKey,
    baseURL: baseURL.replace(/\/$/, ""),
  });
  return client.chatModel(modelId);
}
function cleanJson(text: string) {
  const withoutThinking = text.replace(/<think>[\s\S]*?<\/think>/gi, "").trim();
  const fenced = withoutThinking.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = (fenced?.[1] ?? withoutThinking).trim();
  const firstBrace = candidate.indexOf("{");
  const lastBrace = candidate.lastIndexOf("}");
  return firstBrace >= 0 && lastBrace > firstBrace
    ? candidate.slice(firstBrace, lastBrace + 1)
    : candidate;
}

export async function POST(request: Request) {
  const model = provider();
  if (!model)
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
      { error: "分析上下文超过 1MB 限制。" },
      { status: 413 },
    );
  try {
    const context = await request.json();
    const entities = context?.canvasVersion?.entities;
    if (
      !Array.isArray(entities) ||
      entities.length > 2000 ||
      !context?.analysis
    )
      return Response.json(
        { error: "缺少有效的冻结画布或分析记录。" },
        { status: 400 },
      );
    const result = await generateText({
      model,
      abortSignal: AbortSignal.timeout(35_000),
      maxOutputTokens: 6_000,
      temperature: 0.2,
      providerOptions: {
        "flowbalance-openai-compatible": {
          reasoningEffort: "low",
          textVerbosity: "low",
        },
      },
      system:
        "你是施工总平面流线专业参谋。确定性数值和规范证据是唯一事实来源。不要输出思考过程，不使用 Markdown，只返回一个完整 JSON 对象。字段为 diagnosis:string,evidence:string[],assumptions:string[],patch?:{id,title,rationale,evidence,operations}。diagnosis 不超过 300 个汉字，evidence 和 assumptions 各不超过 5 项，Patch 不超过 3 个操作。操作只能是 {type:'move',entityId,x,y}、{type:'delete',entityId}、{type:'replace-route',entityId,points:[{x,y}]}、{type:'update-property',entityId,key,value}，不得使用 newPoints、propertyName 或 newValue。建议必须引用现有实体 ID。不得声称合规，不得声称已修改画布；证据不足必须进入 assumptions。",
      prompt: JSON.stringify(context),
    });
    // Some OpenAI-compatible reasoning models incorrectly place the final JSON in
    // reasoning_content and leave message.content empty. Parse it only as a strict
    // JSON envelope; never return free-form reasoning to the client.
    const modelOutput = result.text || result.reasoningText || "";
    const cleaned = cleanJson(modelOutput);
    let json: unknown;
    try {
      json = JSON.parse(cleaned);
    } catch (error) {
      throw error;
    }
    const parsed = responseEnvelopeSchema.safeParse(json);
    if (!parsed.success)
      return Response.json(
        { error: "AI 返回内容未通过结构化安全校验，请重试。" },
        { status: 502 },
      );
    const patch = parsed.data.patch
      ? patchSchema.safeParse(parsed.data.patch)
      : null;
    return Response.json({
      diagnosis: parsed.data.diagnosis,
      evidence: parsed.data.evidence,
      assumptions: parsed.data.assumptions,
      ...(patch?.success ? { patch: patch.data } : {}),
      ...(!patch || patch.success
        ? {}
        : {
            warnings: [
              "AI 诊断已保留，但生成的画布 Patch 未通过安全白名单，未进入预览。可重新生成。",
            ],
          }),
    });
  } catch (error) {
    const timedOut =
      error instanceof Error &&
      (error.name === "TimeoutError" || error.name === "AbortError");
    return Response.json(
      {
        error: timedOut
          ? "AI 模型在 35 秒内未返回，请重试或更换响应更快的兼容模型。"
          : error instanceof SyntaxError
            ? "AI 返回了无效 JSON，请重试。"
            : "AI 建议生成失败，请检查兼容端点。",
      },
      { status: timedOut ? 504 : 502 },
    );
  }
}
