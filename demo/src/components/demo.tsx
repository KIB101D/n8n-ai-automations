"use client";

import { useEffect, useRef, useState } from "react";
import type { AgentEvent, Result } from "@/agent/types";
import { EXAMPLES } from "@/data/examples";
import { DICTIONARIES, errorText } from "@/i18n/dictionary";
import type { Lang } from "@/i18n/lang";
import { LeadFormPanel, type LeadForm } from "./lead-form";
import { ManagerCard } from "./manager-card";
import { Tally } from "./tally";
import { Trace } from "./trace";

type Run = { lead: LeadForm; events: AgentEvent[]; running: boolean; error: string | null };

async function* readLines(body: ReadableStream<Uint8Array>): AsyncGenerator<AgentEvent> {
  const reader = body.pipeThrough(new TextDecoderStream() as ReadableWritablePair<string, Uint8Array>).getReader();
  let rest = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    const lines = (rest + value).split("\n");
    rest = lines.pop() ?? "";
    for (const line of lines) if (line) yield JSON.parse(line) as AgentEvent;
  }
}

/** An error whose message is already a sentence for the visitor. */
class Shown extends Error {}

export function Demo({ lang }: { lang: Lang }) {
  const dict = DICTIONARIES[lang];
  const examples = EXAMPLES[lang];
  const [exampleId, setExampleId] = useState<string | null>(examples[0].id);
  const [lead, setLead] = useState<LeadForm>(examples[0].lead);
  const [run, setRun] = useState<Run | null>(null);
  const [runId, setRunId] = useState(0);
  const abort = useRef<AbortController | null>(null);
  const output = useRef<HTMLDivElement>(null);

  useEffect(() => () => abort.current?.abort(), []);

  async function start() {
    abort.current?.abort();
    const controller = new AbortController();
    abort.current = controller;
    setRunId((n) => n + 1);
    setRun({ lead, events: [], running: true, error: null });
    // The answer starts below the form on a phone and above the button on a laptop.
    requestAnimationFrame(() => {
      const top = output.current?.getBoundingClientRect().top ?? 0;
      if (top < 0 || top > window.innerHeight / 2) output.current?.scrollIntoView({ block: "start" });
    });
    const patch = (fn: (r: Run) => Run) => {
      if (abort.current === controller) setRun((r) => (r ? fn(r) : r));
    };
    try {
      const res = await fetch("/api/qualify", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...lead, lang }),
        signal: controller.signal,
      });
      if (!res.ok || !res.body) {
        const { code, minutes } = (await res.json().catch(() => ({ code: "failed" }))) as { code?: string; minutes?: number };
        throw new Shown(errorText(dict, code, minutes));
      }
      let finished = false;
      for await (const e of readLines(res.body)) {
        if (e.type === "error") throw new Shown(errorText(dict, e.code));
        if (e.type === "result") finished = true;
        patch((r) => ({ ...r, events: [...r.events, e] }));
      }
      if (!finished) throw new Shown(dict.errors.dropped);
      patch((r) => ({ ...r, running: false }));
    } catch (err) {
      if (controller.signal.aborted) return;
      const message = err instanceof Shown ? err.message : dict.errors.offline;
      patch((r) => ({ ...r, running: false, error: message }));
    }
  }

  const done = run?.events.find((e) => e.type === "result");
  const result: Result | undefined = done?.result;

  return (
    <div className="desk">
      <LeadFormPanel
        lang={lang}
        lead={lead}
        exampleId={exampleId}
        running={run?.running ?? false}
        onPick={(id) => {
          setExampleId(id);
          setLead(examples.find((e) => e.id === id)!.lead);
        }}
        onChange={(next) => {
          setExampleId(null);
          setLead(next);
        }}
        onSubmit={start}
      />

      <div className="output" ref={output}>
        {!run && (
          <div className="empty">
            <p>{dict.trace.placeholder}</p>
          </div>
        )}
        {run && <Trace events={run.events} running={run.running} dict={dict} />}
        {run?.error && (
          <div className="error" role="alert">
            <p>{run.error}</p>
            <button type="button" onClick={start}>{dict.errors.retry}</button>
          </div>
        )}
        {run && result && (
          <div className="verdict" key={runId}>
            <Tally result={result} dict={dict} />
            <ManagerCard dict={dict} result={result} name={run.lead.name} email={run.lead.email} company={run.lead.company} />
            {result.analysis && (
              <details>
                <summary>{dict.result.raw}</summary>
                <pre>{JSON.stringify(result.analysis, null, 2)}</pre>
              </details>
            )}
            {done && done.modelCalls > 0 && (
              <p className="quiet">{dict.result.total(done.ms / 1000, done.modelCalls)}</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
