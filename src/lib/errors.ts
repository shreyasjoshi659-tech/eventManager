import { NextResponse } from "next/server";

/** Base typed error with HTTP status and retry metadata. */
export class AppError extends Error {
  readonly status: number;
  readonly code: string;
  readonly retryable: boolean;

  constructor(
    message: string,
    status: number,
    code: string,
    retryable = false
  ) {
    super(message);
    this.name = new.target.name;
    this.status = status;
    this.code = code;
    this.retryable = retryable;
  }
}

/** Raised when request validation fails. */
export class ValidationError extends AppError {
  readonly details?: Record<string, string[] | undefined>;

  constructor(
    message: string,
    details?: Record<string, string[] | undefined>
  ) {
    super(message, 400, "VALIDATION_ERROR", false);
    this.details = details;
  }
}

/** Raised when an IP exceeds the configured rate limit. */
export class RateLimitError extends AppError {
  constructor(message = "Rate limit exceeded. Please try again later.") {
    super(message, 429, "RATE_LIMIT_EXCEEDED", true);
  }
}

/** Raised when a cross-origin request is rejected. */
export class OriginError extends AppError {
  constructor(message = "Forbidden origin.") {
    super(message, 403, "FORBIDDEN_ORIGIN", false);
  }
}

/** Raised when a request body exceeds the maximum byte limit. */
export class PayloadTooLargeError extends AppError {
  constructor(message = "Request payload too large.") {
    super(message, 413, "PAYLOAD_TOO_LARGE", false);
  }
}

/** Raised when an AI agent call fails, times out, or returns invalid JSON. */
export class AgentError extends AppError {
  constructor(message: string, retryable = true) {
    super(message, 502, "AGENT_ERROR", retryable);
  }
}

/** Converts any thrown value into a safe, generic JSON error NextResponse. */
export function toErrorResponse(err: unknown): NextResponse {
  if (err instanceof ValidationError) {
    return NextResponse.json(
      { error: err.message, code: err.code, issues: err.details },
      { status: err.status }
    );
  }
  if (err instanceof AppError) {
    return NextResponse.json(
      { error: err.message, code: err.code },
      { status: err.status }
    );
  }
  return NextResponse.json(
    { error: "An unexpected server error occurred.", code: "INTERNAL_ERROR" },
    { status: 500 }
  );
}
