import { qualify } from "@/agent/agent";
import { LIMITS } from "@/agent/config";
import { BusyError, geminiTurns } from "@/agent/gemini";
import { createLimiter } from "@/agent/rate-limit";
import { LeadInput, type AgentEvent } from "@/agent/types";

export const maxDuration = 60;

const perVisitor = createLimiter(15, 10 * 60_000);
const perInstance = createLimiter(60, 10 * 60_000);

const fail = (message: string, status: number, headers?: HeadersInit) => Response.json({ message }, { status, headers });

export async function POST(req: Request) {
  const raw = await req.text();
  if (raw.length > LIMITS.bodyMaxBytes) return fail("Заявка завелика.", 413);

  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return fail("Не вдалося прочитати заявку.", 400);
  }
  const lead = LeadInput.safeParse(body);
  if (!lead.success) return fail(lead.error.issues[0].message, 400);

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return fail("Демо ще не налаштоване: на сервері немає ключа моделі.", 503);

  const ip = req.headers.get("x-real-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
  const visitor = perVisitor(ip);
  const allowed = visitor.ok ? perInstance("all") : visitor;
  if (!allowed.ok) {
    const minutes = Math.ceil(allowed.retryAfterSec / 60);
    return fail(`Забагато заявок поспіль. Спробуйте за ${minutes} хв.`, 429, { "retry-after": String(allowed.retryAfterSec) });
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
        for await (const event of qualify(lead.data, { next: geminiTurns(apiKey), signal: abort.signal })) send(event);
      } catch (err) {
        if (!abort.signal.aborted) {
          console.error("qualify failed", err);
          send({
            type: "error",
            message:
              err instanceof BusyError
                ? "Безкоштовна модель зараз перевантажена. Спробуйте за хвилину."
                : "Агент не впорався з цією заявкою. Спробуйте ще раз.",
          });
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
