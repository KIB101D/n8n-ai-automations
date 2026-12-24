import { expect, test } from "vitest";
import { wrongLanguage } from "@/agent/language";
import type { Analysis } from "@/agent/types";

const analysis = (draft_message: string, summary = "Owner of an online school."): Analysis => ({
  is_spam: false, fit: "medium", business_size: "small", decision_maker: "yes", urgency: "unknown", request_clarity: "vague",
  summary, reasons: [], missing_info: [], company_notes: "", draft_message,
});
const EN = "I own an online school. I would like to grow and meet other entrepreneurs.";
const UK = "Власник онлайн-школи. Хотів би розвиватися і знайомитися з іншими підприємцями.";

test("an English request must not get a Russian or Ukrainian draft", () => {
  expect(wrongLanguage(EN, analysis("Привет, Роман! Спасибо за заявку в бизнес-клуб."), "en")).toEqual(["draft_message"]);
  expect(wrongLanguage(EN, analysis("Привіт, Юліє! Дякую за інтерес до нашого клубу від імені PrintLab."), "en")).toEqual(["draft_message"]);
  expect(wrongLanguage(EN, analysis("Hello, Роман! Thank you for writing to the club."), "en")).toEqual([]);
});

test("a Ukrainian request must not get a Russian draft", () => {
  const notes = "Власник онлайн-школи.";
  expect(wrongLanguage(UK, analysis("Привет, Роман! Чтобы вырасти, давайте созвонимся.", notes), "uk")).toEqual(["draft_message"]);
  expect(wrongLanguage(UK, analysis("Романе, вітаю! Коли вам зручно поговорити?", notes), "uk")).toEqual([]);
});

test("the draft follows the request and the notes follow the page", () => {
  expect(wrongLanguage(UK, analysis("Романе, вітаю! Коли вам зручно поговорити?"), "en")).toEqual([]);
  expect(wrongLanguage(EN, analysis("Hello, Roman!", "Власник онлайн-школи."), "en")).toEqual(["summary"]);
});

test("an empty draft for spam and a request without letters are left alone", () => {
  expect(wrongLanguage(EN, analysis(""), "en")).toEqual([]);
  expect(wrongLanguage("12345", analysis("Hello!"), "en")).toEqual([]);
});
