import { lookup as dnsLookup } from "node:dns";
import { BlockList, isIP, type LookupFunction } from "node:net";
import { parse } from "node-html-parser";
import { Agent, fetch } from "undici";
import { LIMITS } from "./config";

/**
 * A visitor chooses the address and the server opens it, so this is where SSRF
 * would happen. Private and reserved ranges are refused at connection time: the
 * address that was checked is the address that is used, on every redirect.
 */
const blocked = new BlockList();
for (const [net, prefix] of [
  ["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8], ["169.254.0.0", 16],
  ["172.16.0.0", 12], ["192.0.0.0", 24], ["192.0.2.0", 24], ["192.88.99.0", 24], ["192.168.0.0", 16],
  ["198.18.0.0", 15], ["198.51.100.0", 24], ["203.0.113.0", 24], ["224.0.0.0", 4], ["240.0.0.0", 4],
] as const) blocked.addSubnet(net, prefix, "ipv4");

const publicV6 = new BlockList();
publicV6.addSubnet("2000::", 3, "ipv6");
for (const [net, prefix] of [["2001::", 23], ["2001:db8::", 32], ["2002::", 16], ["3fff::", 20]] as const)
  blocked.addSubnet(net, prefix, "ipv6");

export function isPublicAddress(ip: string): boolean {
  const family = isIP(ip);
  if (family === 4) return !blocked.check(ip, "ipv4");
  if (family === 6) return publicV6.check(ip, "ipv6") && !blocked.check(ip, "ipv6");
  return false;
}

class SiteError extends Error {}

const safeLookup: LookupFunction = (hostname, options, callback) => {
  dnsLookup(hostname, { ...options, all: true }, (err, addresses) => {
    if (err) return callback(err, "", 0);
    const ok = addresses.filter((a) => isPublicAddress(a.address));
    if (!ok.length) return callback(new SiteError("адреса закрита для демо"), "", 0);
    if (options.all) return callback(null, ok);
    callback(null, ok[0].address, ok[0].family);
  });
};

const dispatcher = new Agent({ connect: { lookup: safeLookup, timeout: LIMITS.siteTimeoutMs } });

export function checkUrl(raw: string): URL {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new SiteError("некоректна адреса");
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") throw new SiteError("некоректна адреса");
  if (url.port || url.username || url.password) throw new SiteError("некоректна адреса");
  // IP literals skip DNS, so they never reach safeLookup.
  const host = url.hostname.replace(/^\[|\]$/g, "");
  if (isIP(host) && !isPublicAddress(host)) throw new SiteError("адреса закрита для демо");
  return url;
}

export function htmlToText(html: string): string {
  const root = parse(html, { blockTextElements: { script: false, style: false, noscript: false } });
  const title = root.querySelector("title")?.text.trim() ?? "";
  root.querySelectorAll("script, style, noscript, template, nav, footer, svg, title").forEach((n) => n.remove());
  const body = (root.querySelector("body") ?? root).structuredText.replace(/[ \t]+/g, " ").replace(/\s*\n\s*/g, "\n").trim();
  return [title, body].filter(Boolean).join("\n").slice(0, LIMITS.siteMaxChars);
}

async function readCapped(body: AsyncIterable<Uint8Array>): Promise<string> {
  const chunks: Uint8Array[] = [];
  let size = 0;
  for await (const chunk of body) {
    chunks.push(chunk);
    size += chunk.byteLength;
    if (size >= LIMITS.siteMaxBytes) break;
  }
  return Buffer.concat(chunks).toString("utf8");
}

export type SiteResult = { ok: true; text: string } | { ok: false; reason: string };

export async function readWebsite(raw: string, signal?: AbortSignal): Promise<SiteResult> {
  const timeout = AbortSignal.timeout(LIMITS.siteTimeoutMs);
  try {
    let url = checkUrl(raw);
    for (let hop = 0; hop <= LIMITS.siteMaxRedirects; hop++) {
      const res = await fetch(url, {
        dispatcher,
        redirect: "manual",
        signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
        headers: { "user-agent": "lead-agent-demo (+https://github.com/KIB101D/n8n-ai-automations)", accept: "text/html" },
      });
      const location = res.headers.get("location");
      if (res.status >= 300 && res.status < 400 && location) {
        await res.body?.cancel();
        url = checkUrl(new URL(location, url).href);
        continue;
      }
      const isHtml = /text\/html|application\/xhtml/i.test(res.headers.get("content-type") ?? "");
      if (!res.ok || !isHtml || !res.body) {
        await res.body?.cancel();
        return { ok: false, reason: res.ok ? "це не вебсторінка" : `сайт відповів кодом ${res.status}` };
      }
      const text = htmlToText(await readCapped(res.body));
      return text ? { ok: true, text } : { ok: false, reason: "на сторінці немає тексту" };
    }
    return { ok: false, reason: "забагато переадресацій" };
  } catch (err) {
    if (signal?.aborted) throw err;
    const known = [err, (err as { cause?: unknown })?.cause].find((e) => e instanceof SiteError);
    if (known) return { ok: false, reason: (known as SiteError).message };
    return { ok: false, reason: timeout.aborted ? "сайт не відповів вчасно" : "сайт не відкрився" };
  }
}
