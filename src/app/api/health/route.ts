import { NextResponse } from "next/server";
import { getGeminiModel, isMockMode } from "@/lib/agents/gemini";

export const runtime = "nodejs";

export async function GET(): Promise<Response> {
  return NextResponse.json({
    service: "Threefold — Agent Trio Event Planner",
    status: "ok",
    mockMode: isMockMode(),
    model: getGeminiModel(),
    timestamp: new Date().toISOString(),
  });
}
