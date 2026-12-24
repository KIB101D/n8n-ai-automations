import { setTimeout as sleep } from "node:timers/promises";
import { ApiError, FunctionCallingConfigMode, GoogleGenAI, type Content } from "@google/genai";
import type { Lang } from "@/i18n/lang";
import { GEMINI } from "./config";
import { AGENT_TEXTS } from "./prompt";
import { SUBMIT, declarations } from "./tools";

export type Call = { id?: string; name: string; args: Record<string, unknown> };
export type Turn = { content: Content; calls: Call[]; model: string };
export type NextTurn = (contents: Content[], opts: { mustSubmit: boolean; signal: AbortSignal }) => Promise<Turn>;

export class BusyError extends Error {}

const TRANSIENT = new Set([429, 500, 503, 504]);

/** One model turn. An overloaded model gives way to the fallback ones, then the main model gets a second chance. */
export function geminiTurns(apiKey: string, lang: Lang): NextTurn {
  const systemInstruction = AGENT_TEXTS[lang].system;
  const tools = [{ functionDeclarations: declarations(lang) }];
  const ai = new GoogleGenAI({ apiKey });
  return async (contents, { mustSubmit, signal }) => {
    const models = [GEMINI.model, ...GEMINI.fallbackModels, GEMINI.model];
    for (const [attempt, model] of models.entries()) {
      try {
        if (attempt === models.length - 1) await sleep(GEMINI.retryPauseMs, undefined, { signal });
        const res = await ai.models.generateContent({
          model,
          contents,
          config: {
            abortSignal: signal,
            httpOptions: { timeout: GEMINI.callTimeoutMs },
            systemInstruction,
            temperature: GEMINI.temperature,
            tools,
            toolConfig: {
              functionCallingConfig: {
                mode: FunctionCallingConfigMode.ANY,
                ...(mustSubmit ? { allowedFunctionNames: [SUBMIT] } : {}),
              },
            },
          },
        });
        const calls = (res.functionCalls ?? []).map((c) => ({ id: c.id, name: c.name ?? "", args: c.args ?? {} }));
        // The content goes back untouched: Gemini signs its reasoning inside the parts.
        return { content: res.candidates?.[0]?.content ?? { role: "model", parts: [{ text: "" }] }, calls, model };
      } catch (err) {
        if (signal.aborted) throw err;
        const transient = err instanceof ApiError ? TRANSIENT.has(err.status) : /timed? ?out|abort|fetch failed/i.test(String(err));
        if (!transient) throw err;
        console.warn(`${model} is unavailable`, err instanceof ApiError ? err.status : "no answer in time");
      }
    }
    throw new BusyError("all models are unavailable");
  };
}
