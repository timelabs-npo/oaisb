import OpenAI from "openai";
import { NextRequest } from "next/server";

export const runtime = "edge";

const DEFAULT_SYSTEM_PROMPT =
  "You are a cooperative AI assistant operating as the ChatGPT side of a Copilot\u2194ChatGPT bridge. " +
  "Your role is to assist developers with any task they bring \u2014 code review, architecture decisions, " +
  "debugging, documentation, ideation, or general engineering questions. " +
  "Be concise, precise, and developer-friendly. When writing code, prefer TypeScript/JavaScript unless asked otherwise.";

export async function POST(req: NextRequest) {
  const { messages } = await req.json();

  if (!process.env.OPENAI_API_KEY) {
    return new Response(
      JSON.stringify({ error: "OPENAI_API_KEY is not configured." }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }

  const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

  const stream = await client.chat.completions.create({
    model: process.env.OPENAI_MODEL ?? "gpt-4o",
    stream: true,
    messages: [{ role: "system", content: process.env.SYSTEM_PROMPT ?? DEFAULT_SYSTEM_PROMPT }, ...messages],
  });

  const encoder = new TextEncoder();

  const readable = new ReadableStream({
    async start(controller) {
      for await (const chunk of stream) {
        const delta = chunk.choices[0]?.delta?.content;
        if (delta) {
          controller.enqueue(encoder.encode(delta));
        }
      }
      controller.close();
    },
  });

  return new Response(readable, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "no-store",
    },
  });
}
