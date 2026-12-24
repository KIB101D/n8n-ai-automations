import type { Content, Part } from "@google/genai";
import type { Lang } from "@/i18n/lang";
import { LIMITS } from "./config";
import type { NextTurn } from "./gemini";
import { findByEmail } from "./history";
import { wrongLanguage } from "./language";
import { AGENT_TEXTS, leadPrompt } from "./prompt";
import { scoreLead } from "./score";
import { SUBMIT, runTool } from "./tools";
import { Analysis, type AgentEvent, type Lead } from "./types";
import { readWebsite } from "./website";

type Options = { next: NextTurn; lang: Lang; signal?: AbortSignal; read?: typeof readWebsite };

const describe = (issues: { path: PropertyKey[]; message: string }[]) =>
  issues.slice(0, 6).map((i) => `${i.path.join(".") || "(root)"}: ${i.message}`);

/**
 * The loop: the model picks the next tool or submits its analysis, and the code
 * runs the tool, checks the answer and does the scoring.
 */
export async function* qualify(lead: Lead, { next, lang, signal, read = readWebsite }: Options): AsyncGenerator<AgentEvent> {
  const replies = AGENT_TEXTS[lang].replies;
  const started = performance.now();
  const since = (t: number) => Math.round(performance.now() - t);
  const limit = AbortSignal.timeout(LIMITS.runTimeoutMs);
  const stop = signal ? AbortSignal.any([signal, limit]) : limit;

  // An exact match needs no model: a lookup is cheaper and never wrong.
  const past = findByEmail(lead.email, lang);
  yield { type: "duplicate_check", found: Boolean(past), ms: since(started) };
  if (past) {
    const { lead_id, received_at, request } = past;
    yield {
      type: "result",
      result: { segment: "duplicate", score: null, parts: [], capped: false, analysis: null, duplicateOf: { lead_id, received_at, request } },
      ms: since(started),
      modelCalls: 0,
    };
    return;
  }

  const contents: Content[] = [{ role: "user", parts: [{ text: leadPrompt(lead, lang) }] }];
  const seen = new Map<string, Record<string, unknown>>();

  for (let step = 1; step <= LIMITS.maxSteps; step++) {
    yield { type: "thinking", step };
    const t = performance.now();
    const mustSubmit = step >= LIMITS.maxSteps - 1 || seen.size >= LIMITS.maxToolCalls;
    const turn = await next(contents, { mustSubmit, signal: stop });
    const turnMs = since(t);
    contents.push(turn.content);

    const answers: Part[] = [];
    const answer = (call: { id?: string; name: string }, response: Record<string, unknown>) =>
      answers.push({ functionResponse: { ...(call.id ? { id: call.id } : {}), name: call.name, response } });

    // Tools first: an analysis sent next to a tool call was written without its result.
    const wantsTools = turn.calls.some((c) => c.name !== SUBMIT);

    for (const call of turn.calls) {
      if (call.name === SUBMIT) {
        if (wantsTools && !mustSubmit) {
          answer(call, { error: replies.toolsFirst });
          continue;
        }
        const parsed = Analysis.safeParse(call.args);
        // On the last turn a finished analysis is worth more than the right language.
        const wrong = parsed.success && step < LIMITS.maxSteps ? wrongLanguage(lead.request, parsed.data, lang) : [];
        if (parsed.success && !wrong.length) {
          yield { type: "analysis", model: turn.model, ms: turnMs };
          yield {
            type: "result",
            result: { ...scoreLead(parsed.data), analysis: parsed.data, duplicateOf: null },
            ms: since(started),
            modelCalls: step,
          };
          return;
        }
        const problems = parsed.success
          ? wrong.map((field) => `${field}: ${field === "summary" ? replies.notesLanguage : replies.draftLanguage}`)
          : describe(parsed.error.issues);
        yield { type: "correction", problems };
        answer(call, { error: replies.invalid, problems });
        continue;
      }

      if (call.name !== "company_history" && call.name !== "company_website") {
        answer(call, { error: replies.unknownTool });
        continue;
      }

      const key = `${call.name}:${JSON.stringify(call.args)}`;
      const cached = seen.get(key);
      if (cached || seen.size >= LIMITS.maxToolCalls) {
        answer(call, cached ?? { error: replies.limit });
        continue;
      }
      const toolStarted = performance.now();
      const { input, ok, note, response } = await runTool(call.name, call.args, { lead, lang, signal: stop, read });
      seen.set(key, response);
      answer(call, response);
      yield { type: "tool", name: call.name, input, ok, note, ms: since(toolStarted) };
    }

    contents.push({ role: "user", parts: answers.length ? answers : [{ text: replies.callFunction }] });
  }
  throw new Error("The model did not return a valid analysis within the step limit");
}
