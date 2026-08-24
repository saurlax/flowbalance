export function GET() {
  const configured = Boolean(
    process.env.OPENAI_COMPAT_API_KEY &&
    process.env.OPENAI_COMPAT_BASE_URL &&
    process.env.OPENAI_COMPAT_MODEL,
  );
  return Response.json(
    {
      configured,
      model: configured ? process.env.OPENAI_COMPAT_MODEL : undefined,
    },
    { status: configured ? 200 : 503 },
  );
}
