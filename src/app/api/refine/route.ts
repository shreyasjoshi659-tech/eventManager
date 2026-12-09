import { NextResponse } from "next/server";
import { runAgentTrioStream } from "@/lib/agents/orchestrator";
import { toErrorResponse, ValidationError, RateLimitError } from "@/lib/errors";
import { RefineInputSchema } from "@/lib/schemas";
import { checkRateLimit, getClientIp } from "@/lib/utils/rateLimit";
import {
  assertJsonContentType,
  assertSameOrigin,
  readJsonBodyWithLimit,
} from "@/lib/utils/security";
import { createSseResponse } from "@/lib/utils/sse";

export const runtime = "nodejs";

export async function GET(): Promise<Response> {
  return NextResponse.json(
    { error: "Method Not Allowed. Use POST /api/refine." },
    { status: 405, headers: { Allow: "POST" } }
  );
}

export async function POST(request: Request): Promise<Response> {
  try {
    assertSameOrigin(request);

    const mediaError = assertJsonContentType(request);
    if (mediaError) return mediaError;

    const ip = getClientIp(request);
    const { allowed } = await checkRateLimit(ip);
    if (!allowed) {
      throw new RateLimitError();
    }

    const body = await readJsonBodyWithLimit(request);
    const parsed = RefineInputSchema.safeParse(body);
    if (!parsed.success) {
      throw new ValidationError(
        "Validation failed",
        parsed.error.flatten().fieldErrors
      );
    }

    return createSseResponse(request.signal, async (emit) => {
      await runAgentTrioStream({
        input: parsed.data.input,
        existingPlan: parsed.data.currentPlan,
        changeRequest: parsed.data.changeRequest,
        emit,
        signal: request.signal,
      });
    });
  } catch (err) {
    return toErrorResponse(err);
  }
}
