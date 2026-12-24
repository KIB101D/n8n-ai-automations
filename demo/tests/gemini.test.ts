import { ApiError } from "@google/genai";
import { beforeEach, expect, test, vi } from "vitest";
import { GEMINI } from "@/agent/config";
import { BusyError, geminiTurns } from "@/agent/gemini";

const generateContent = vi.hoisted(() => vi.fn());
vi.mock("@google/genai", async (original) => ({
  ...(await original<typeof import("@google/genai")>()),
  GoogleGenAI: class {
    models = { generateContent };
  },
}));

const busy = () => new ApiError({ status: 503, message: "overloaded" });
const answer = { functionCalls: [{ name: "submit_analysis", args: {} }], candidates: [{ content: { role: "model", parts: [] } }] };
const turn = (signal = new AbortController().signal) => geminiTurns("key", "en")([], { mustSubmit: false, signal });
const asked = () => generateContent.mock.calls.map(([req]) => req.model);

beforeEach(() => {
  generateContent.mockReset();
  GEMINI.model = "main";
  GEMINI.fallbackModels = ["second", "third"];
  GEMINI.retryPauseMs = 1;
  vi.spyOn(console, "warn").mockImplementation(() => {});
});

test("an overloaded model gives way to the next one", async () => {
  generateContent.mockRejectedValueOnce(busy()).mockResolvedValueOnce(answer);
  expect((await turn()).model).toBe("second");
});

test("a hanging model is skipped and the main one gets a second chance", async () => {
  const hung = new DOMException("This operation was aborted", "AbortError");
  generateContent.mockRejectedValueOnce(busy()).mockRejectedValueOnce(hung).mockRejectedValueOnce(busy()).mockResolvedValueOnce(answer);
  expect((await turn()).model).toBe("main");
  expect(asked()).toEqual(["main", "second", "third", "main"]);
});

test("the visitor is told the model is busy only after every attempt", async () => {
  generateContent.mockImplementation(() => Promise.reject(busy()));
  await expect(turn()).rejects.toBeInstanceOf(BusyError);
  expect(asked()).toHaveLength(4);
});

test("a wrong key or a closed page stops the attempts at once", async () => {
  generateContent.mockRejectedValue(new ApiError({ status: 400, message: "bad key" }));
  await expect(turn()).rejects.toBeInstanceOf(ApiError);
  await expect(turn(AbortSignal.abort())).rejects.toBeInstanceOf(ApiError);
  expect(asked()).toEqual(["main", "main"]);
});
