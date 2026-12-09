import { MAX_REQUEST_BODY_BYTES } from "@/lib/config";
import {
  OriginError,
  PayloadTooLargeError,
  ValidationError,
} from "@/lib/errors";

/** Verifies Content-Type header is application/json; returns 415 otherwise. */
export function assertJsonContentType(request: Request): Response | null {
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().includes("application/json")) {
    return Response.json(
      { error: "Unsupported Media Type. Expected application/json." },
      { status: 415 }
    );
  }
  return null;
}

/** Rejects cross-origin requests whose Origin host differs from Host. */
export function assertSameOrigin(request: Request): void {
  const origin = request.headers.get("origin");
  if (!origin) return;

  const host = request.headers.get("host");
  if (!host) return;

  try {
    const parsedOrigin = new URL(origin);
    if (parsedOrigin.host !== host) {
      throw new OriginError("Cross-origin API requests are forbidden.");
    }
  } catch (err) {
    if (err instanceof OriginError) throw err;
    throw new OriginError("Invalid Origin header.");
  }
}

/** Reads and parses JSON body while enforcing MAX_REQUEST_BODY_BYTES. */
export async function readJsonBodyWithLimit(
  request: Request,
  maxBytes = MAX_REQUEST_BODY_BYTES
): Promise<unknown> {
  const contentLength = request.headers.get("content-length");
  if (contentLength && Number(contentLength) > maxBytes) {
    throw new PayloadTooLargeError("Request body exceeds 64 KB limit.");
  }

  const rawText = await request.text();
  if (Buffer.byteLength(rawText, "utf8") > maxBytes) {
    throw new PayloadTooLargeError("Request body exceeds 64 KB limit.");
  }

  try {
    return JSON.parse(rawText);
  } catch {
    throw new ValidationError("Malformed JSON payload.");
  }
}
