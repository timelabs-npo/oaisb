import { NextResponse } from "next/server";

export const runtime = "edge";

export async function GET() {
  const apiKey = process.env.OPENAI_API_KEY;
  const model = process.env.OPENAI_MODEL ?? "gpt-4o";

  let openaiReachable = false;
  if (apiKey) {
    try {
      const res = await fetch("https://api.openai.com/v1/models", {
        headers: { Authorization: "Bearer " + apiKey },
        signal: AbortSignal.timeout(5000),
      });
      openaiReachable = res.ok;
    } catch {
      openaiReachable = false;
    }
  }

  const status = apiKey && openaiReachable ? "connected" : "disconnected";

  return NextResponse.json({
    status,
    copilot: "active",
    chatgpt: status,
    model,
    timestamp: new Date().toISOString(),
  });
}
