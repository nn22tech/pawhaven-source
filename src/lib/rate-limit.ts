import { NextRequest } from "next/server";

/**
 * Lightweight in-memory rate limiter for public POST endpoints
 * (adoption applications, checkout, contact form).
 *
 * On Vercel serverless this is per-instance (best effort), but it still
 * blocks the bulk of scripted abuse — enough to protect the free tiers
 * of Neon (storage), Resend (100 emails/day) and serverless hours.
 *
 * Sliding window: each key keeps a list of recent hit timestamps.
 * The map is pruned on every call, so it can never grow unbounded.
 */

const hits = new Map<string, number[]>();

function prune(now: number, windowMs: number) {
  // Drop expired entries so the Map doesn't grow without bound.
  if (hits.size > 5000) {
    for (const [key, stamps] of hits) {
      if (!stamps.some((t) => t > now - windowMs)) hits.delete(key);
    }
  }
}

/** Returns true when the request is allowed. */
export function rateLimit(req: NextRequest, opts?: { limit?: number; windowMs?: number }): boolean {
  const limit = opts?.limit ?? 5;
  const windowMs = opts?.windowMs ?? 10 * 60 * 1000; // 5 per 10 min by default

  const ip =
    req.headers.get("x-real-ip") ||
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "unknown";
  const now = Date.now();
  prune(now, windowMs);

  const stamps = (hits.get(ip) || []).filter((t) => t > now - windowMs);
  if (stamps.length >= limit) {
    hits.set(ip, stamps);
    return false;
  }
  stamps.push(now);
  hits.set(ip, stamps);
  return true;
}

/** 429 response with a Retry-After that matches the window. */
export function tooManyRequests(windowMs?: number): Response {
  const res = new Response(JSON.stringify({ error: "Too many requests. Please try again later." }), {
    status: 429,
    headers: {
      "Content-Type": "application/json",
      "Retry-After": String(Math.ceil((windowMs ?? 10 * 60 * 1000) / 1000)),
    },
  });
  return res;
}
