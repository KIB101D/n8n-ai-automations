import { ApiError, FunctionCallingConfigMode, GoogleGenAI, type Content } from "@google/genai";
import { GEMINI } from "./config";
import { SYSTEM_PROMPT } from "./prompt";
import { DECLARATIONS, SUBMIT } from "./tools";

export type Call = { id?: string; name: string; args: Record<string, unknown> };
export type Turn = { content: Content; calls: Call[]; model: string };
export type NextTurn = (contents: Content[], opts: { mustSubmit: boolean; signal: AbortSignal }) => Promise<Turn>;

export class BusyError extends Error {}

const TRANSIENT = new Set([429, 500, 503, 504]);

/** One model turn, moving on to the fallback models when a model is overloaded. */
export function geminiTurns(apiKey: string): NextTurn {
  const ai = new GoogleGenAI({ apiKey });
  return async (contents, { mustSubmit, signal }) => {
    for (const model of [GEMINI.model, ...GEMINI.fallbackModels]) {
      try {
        const res = await ai.models.generateContent({
          model,
          contents,
          config: {
            abortSignal: signal,
            httpOptions: { timeout: GEMINI.callTimeoutMs },
            systemInstruction: SYSTEM_PROMPT,
            temperature: GEMINI.temperature,
            tools: [{ functionDeclarations: DECLARATIONS }],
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
        console.warn(`${model} is unavailable`, err instanceof ApiError ? err.status : err);
      }
    }
    throw new BusyError("all models are unavailable");
  };
}
