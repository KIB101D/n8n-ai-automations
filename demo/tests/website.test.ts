import { expect, test } from "vitest";
import { createLimiter } from "@/agent/rate-limit";
import { LeadInput } from "@/agent/types";
import { checkUrl, htmlToText, isPublicAddress, readWebsite } from "@/agent/website";

test.each(["127.0.0.1", "10.1.2.3", "172.31.0.1", "192.168.1.1", "169.254.169.254", "100.64.0.1", "0.0.0.0", "::1", "::", "fd00::1", "fe80::1", "::ffff:127.0.0.1", "::ffff:8.8.8.8", "64:ff9b::7f00:1", "2002:7f00:1::", "not-an-ip"])(
  "%s is refused", (ip) => expect(isPublicAddress(ip)).toBe(false),
);
test.each(["8.8.8.8", "76.76.21.21", "2606:4700::1111"])("%s is allowed", (ip) => expect(isPublicAddress(ip)).toBe(true));

test.each(["file:///etc/passwd", "ftp://a.ua", "http://127.0.0.1/", "http://2130706433/", "http://0x7f.1/", "http://[::1]/", "https://a.ua:8080/", "https://u:p@a.ua/", "nope"])(
  "%s is rejected before any request", (url) => expect(() => checkUrl(url)).toThrow(),
);

test("a name that resolves to a private address is refused", async () => {
  expect(await readWebsite("http://localhost/")).toEqual({ ok: false, reason: "адреса закрита для демо" });
});

test("page text keeps the content and drops scripts, menus and footers", () => {
  const text = htmlToText("<title>Друк &amp; Ко</title><body><nav>Меню</nav><h1>Друкарня</h1><script>steal()</script><p>Візитки   за день</p><footer>©</footer></body>");
  expect(text).toBe("Друк & Ко\nДрукарня\nВізитки за день");
});

test("the limiter opens again after the window", () => {
  const hit = createLimiter(2, 1000);
  expect([hit("a", 0).ok, hit("a", 100).ok, hit("b", 100).ok]).toEqual([true, true, true]);
  expect(hit("a", 200)).toEqual({ ok: false, retryAfterSec: 1 });
  expect(hit("a", 1050).ok).toBe(true);
});

test("the form input is normalised and capped", () => {
  const ok = LeadInput.parse({ name: " Ira ", email: " IRA@Shop.UA ", website: "shop.ua", request: "hi" });
  expect(ok).toMatchObject({ name: "Ira", email: "ira@shop.ua", website: "https://shop.ua", company: "", team_size: "" });
  expect(LeadInput.safeParse({ name: "a", email: "a@b.ua", request: "x".repeat(1501) }).success).toBe(false);
});
