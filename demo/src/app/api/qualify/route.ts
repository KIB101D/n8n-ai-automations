import { z } from "zod";
import { qualify } from "@/agent/agent";
import { LIMITS } from "@/agent/config";
import { BusyError, geminiTurns } from "@/agent/gemini";
import { createLimiter } from "@/agent/rate-limit";
import { LeadInput, type AgentEvent } from "@/agent/types";
import { LANGS } from "@/i18n/lang";

export const maxDuration = 60;

const Body = LeadInput.extend({ lang: z.enum(LANGS, "invalid").default("en") });

const perVisitor = createLimiter(15, 10 * 60_000);
const perInstance = createLimiter(60, 10 * 60_000);

/** Errors are codes: the page knows the visitor's language, the API does not have to. */
const fail = (code: string, status: number, extra: { minutes?: number; retryAfterSec?: number } = {}) =>
  Response.json(
    { code, minutes: extra.minutes },
    { status, headers: extra.retryAfterSec ? { "retry-after": String(extra.retryAfterSec) } : undefined },
  );

export async function POST(req: Request) {
  const raw = await req.text();
  if (raw.length > LIMITS.bodyMaxBytes) return fail("too_large", 413);

  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return fail("invalid", 400);
  }
  const body = Body.safeParse(json);
  if (!body.success) return fail(body.error.issues[0].message, 400);
  const { lang, ...lead } = body.data;

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return fail("no_key", 503);

  const ip = req.headers.get("x-real-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
  const visitor = perVisitor(ip);
  const allowed = visitor.ok ? perInstance("all") : visitor;
  if (!allowed.ok) {
    const { retryAfterSec } = allowed;
    return fail("rate_limited", 429, { minutes: Math.ceil(retryAfterSec / 60), retryAfterSec });
  }

  const encoder = new TextEncoder();
  const abort = new AbortController();
  req.signal.addEventListener("abort", () => abort.abort());

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: AgentEvent) => {
        if (!abort.signal.aborted) controller.enqueue(encoder.encode(JSON.stringify(event) + "\n"));
      };
      try {
        for await (const event of qualify(lead, { next: geminiTurns(apiKey, lang), lang, signal: abort.signal })) send(event);
      } catch (err) {
        if (!abort.signal.aborted) {
          console.error("qualify failed", err);
          send({ type: "error", code: err instanceof BusyError ? "busy" : "failed" });
        }
      } finally {
        if (!abort.signal.aborted) controller.close();
      }
    },
    cancel: () => abort.abort(),
  });

  return new Response(stream, {
    headers: { "content-type": "application/x-ndjson; charset=utf-8", "cache-control": "no-store", "x-accel-buffering": "no" },
  });
}
