import { Annotation, END, MessagesAnnotation, START, StateGraph } from "@langchain/langgraph";
import { ToolNode } from "@langchain/langgraph/prebuilt";
import { ChatGroq } from "@langchain/groq";
import { AIMessage, HumanMessage, SystemMessage, ToolMessage, type BaseMessage } from "@langchain/core/messages";
import { z } from "zod";
import { AI } from "@/config/ai";
import { DOC_INDEX, makeTools } from "./tools";
import { render } from "./prompts";
import type { AgentEvent, ReviewRow, RowResult } from "./events";

/**
 * The review agent: a LangGraph workflow (docs/04-design/agent-spec.md).
 *
 *   START → agent ──(tool calls, ≤ maxToolRounds)──▶ tools ──▶ agent …
 *              │
 *              └─(done or out of rounds)──▶ record (review mode) ──▶ END
 *                                         └▶ END (ask mode: the agent's answer)
 *
 * Limits (AR-06, OR-02): tool rounds, recursion limit, per-call and per-run time-outs, a token budget.
 * Owner: AI engineer.
 */

export const MAX_TOOL_ROUNDS = AI.maxToolRounds;

const State = Annotation.Root({
  ...MessagesAnnotation.spec,
  rounds: Annotation<number>({ reducer: (a, b) => a + b, default: () => 0 }),
  results: Annotation<RowResult[]>({ reducer: (_a, b) => b, default: () => [] }),
});
type S = typeof State.State;

export const ResultSchema = z.object({
  results: z.array(
    z.object({
      row: z.number().describe("Row number from the input"),
      status: z.enum(["Pass", "Partial", "Fail", "N/A"]),
      evidence: z.string().describe("Files, documents or app tests used"),
      observation: z.string().describe("What you found, in 1-2 plain sentences"),
      recommendation: z.string().describe("Short fix; empty string if Pass"),
    }),
  ),
});

export class AgentError extends Error {
  constructor(message: string, public code: string) {
    super(message);
  }
}

export interface RunStats { tokens: number; llmCalls: number; toolCalls: number; ms: number }

export function describeError(e: unknown): { code: string; message: string; wait?: number } {
  const err = e as { status?: number; message?: string; name?: string };
  const msg = String(err?.message ?? e);
  const num = /\b(4\d\d|5\d\d)\b/.exec(msg)?.[1];
  const status = err?.status ?? (num ? Number(num) : undefined);
  if (e instanceof AgentError) return { code: e.code, message: e.message };
  if (err?.name === "AbortError" || /aborted/i.test(msg)) return { code: "cancelled", message: "Stopped." };
  if (status === 401 || /invalid api key|invalid_api_key/i.test(msg)) return { code: "auth", message: "Groq rejected the API key. Check it in Settings." };
  if (status === 429 || /rate.?limit/i.test(msg)) {
    const m = /try again in (?:(\d+)m)?([\d.]+)s/i.exec(msg);
    const wait = m ? Number(m[1] ?? 0) * 60 + Number(m[2]) : 20;
    const daily = /tokens per day|TPD|requests per day|RPD/i.test(msg);
    return { code: daily ? "daily_limit" : "rate_limit", message: daily ? "Your Groq key has reached its daily limit for this model. Try another model in Settings, or continue tomorrow." : "Groq rate limit reached for this key.", wait };
  }
  if (/tool_use_failed|failed to call a function/i.test(msg)) return { code: "tool_use_failed", message: "The model produced a malformed tool call." };
  if (status === 413 || /context_length|too large|reduce the length/i.test(msg)) return { code: "too_large", message: "The request was too large for this model. Use fewer rows per batch in Settings." };
  if (status === 404 || /model_not_found|does not exist/i.test(msg)) return { code: "model", message: "This model is not available on your Groq key. Pick another model in Settings." };
  if (status && status >= 500) return { code: "upstream", message: "Groq is having a problem right now. Try again in a minute." };
  return { code: "upstream", message: "The AI service returned an unexpected error. Try again." };
}

/** Output validation (CD-07): only requested rows, allowed statuses, bounded text, one result per row. */
export function validateResults(raw: unknown, requested: number[]): { rows: RowResult[]; dropped: number } {
  const allowed = new Set(requested);
  const seen = new Set<number>();
  const rows: RowResult[] = [];
  let dropped = 0;
  const STATUS: Record<string, RowResult["status"]> = { pass: "Pass", partial: "Partial", fail: "Fail", "n/a": "N/A", na: "N/A" };
  for (const r of Array.isArray(raw) ? raw : []) {
    const o = r as Record<string, unknown>;
    const row = Number(o?.row);
    const status = STATUS[String(o?.status ?? "").trim().toLowerCase()];
    if (!allowed.has(row) || seen.has(row) || !status) { dropped++; continue; }
    seen.add(row);
    const s = (v: unknown, n: number) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, n);
    rows.push({ row, status, evidence: s(o.evidence, 400), observation: s(o.observation, 800), recommendation: status === "Pass" ? "" : s(o.recommendation, 500) });
  }
  return { rows, dropped };
}

function parseJsonArray(text: string): unknown[] {
  const m = text.match(/\[[\s\S]*\]/);
  if (!m) return [];
  try {
    const arr = JSON.parse(m[0]);
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

/** Plain-text record of what the agent looked at, so the final step needs no tool-call history. */
function transcript(msgs: BaseMessage[]): string {
  const out: string[] = [];
  for (const m of msgs) {
    if (m instanceof ToolMessage) out.push(`[${m.name ?? "tool"} result]\n${String(m.content).slice(0, 1800)}`);
    else if (m instanceof AIMessage) {
      const t = typeof m.content === "string" ? m.content.trim() : "";
      if (t) out.push(`[agent note] ${t.slice(0, 800)}`);
      for (const c of m.tool_calls ?? []) out.push(`[agent called ${c.name}] ${JSON.stringify(c.args).slice(0, 200)}`);
    }
  }
  return out.join("\n\n").slice(-24000);
}

export interface RunOptions {
  apiKey: string;
  model: string;
  mode: "review" | "ask";
  prompt: string;
  rows?: ReviewRow[];
  prior?: string;
  question?: string;
  history?: { role: "user" | "assistant"; content: string }[];
  context?: string;
  emit: (e: AgentEvent) => void;
  signal?: AbortSignal;
}

function systemPrompt(o: RunOptions): string {
  const project_context = render("project_context", { max_tool_rounds: String(MAX_TOOL_ROUNDS), document_index: DOC_INDEX });
  if (o.mode === "ask")
    return render("ask_agent.system", {
      project_context,
      review_context: o.context ? `\n## Review results so far (row: status, observation)\n${o.context}` : "",
    });
  return render("review_agent.system", {
    reviewer_instruction: o.prompt,
    project_context,
    prior_ratings: o.prior ? `- Ratings of earlier phases in this run (for checks that depend on them): ${o.prior}` : "",
    rows_json: JSON.stringify(o.rows ?? [], null, 1),
  });
}

const usage = (m: unknown) => Number((m as { usage_metadata?: { total_tokens?: number } })?.usage_metadata?.total_tokens ?? 0);

export async function runAgent(o: RunOptions): Promise<RunStats> {
  const started = Date.now();
  const stats: RunStats = { tokens: 0, llmCalls: 0, toolCalls: 0, ms: 0 };
  const runTimeout = AbortSignal.timeout(AI.runTimeoutMs);
  const runSignal = o.signal ? AbortSignal.any([o.signal, runTimeout]) : runTimeout;
  const emit = (e: AgentEvent) => { if (e.t === "tool") stats.toolCalls++; o.emit(e); };
  const llm = new ChatGroq({ apiKey: o.apiKey, model: o.model, temperature: AI.temperature, maxRetries: 0 });
  const tools = makeTools(emit);
  const llmWithTools = llm.bindTools(tools);

  /** One model call with a time-out, retries for rate limits, and the token budget. */
  async function call<T>(fn: (signal: AbortSignal) => Promise<T>): Promise<T> {
    let retriedOnce = false;
    for (let attempt = 0; ; attempt++) {
      if (stats.tokens >= AI.maxTokensPerRun) throw new AgentError(`This batch reached its token budget (${AI.maxTokensPerRun.toLocaleString()} tokens) and was stopped.`, "budget");
      const callTimeout = AbortSignal.timeout(AI.llmCallTimeoutMs);
      try {
        stats.llmCalls++;
        const out = await fn(AbortSignal.any([runSignal, callTimeout]));
        return out;
      } catch (e) {
        if (o.signal?.aborted) throw new AgentError("Stopped.", "cancelled");
        if (runTimeout.aborted) throw new AgentError("This batch took too long and was stopped.", "timeout");
        if (callTimeout.aborted) {
          if (!retriedOnce) { retriedOnce = true; continue; }
          throw new AgentError("The model took too long to answer.", "timeout");
        }
        const d = describeError(e);
        if (d.code === "rate_limit" && attempt < AI.rateLimitRetries) {
          const secs = Math.min(AI.maxRateLimitWaitS, Math.ceil(d.wait ?? 20) + 1);
          emit({ t: "wait", seconds: secs, text: `Groq rate limit for this key. Waiting ${secs}s, then continuing…` });
          await new Promise((r, rej) => {
            const tm = setTimeout(r, secs * 1000);
            runSignal.addEventListener("abort", () => { clearTimeout(tm); rej(new AgentError("Stopped.", "cancelled")); }, { once: true });
          });
          continue;
        }
        if (d.code === "tool_use_failed" && !retriedOnce) { retriedOnce = true; continue; }
        throw new AgentError(d.message, d.code);
      }
    }
  }

  const agent = async (s: S) => {
    if (o.mode === "ask" && s.rounds >= MAX_TOOL_ROUNDS) {
      const res = await call((signal) =>
        llm.invoke([s.messages[0], new HumanMessage(`Question: ${(o.question ?? "").slice(0, AI.maxQuestionChars)}\n\nEvidence you gathered:\n${transcript(s.messages)}\n\nNow answer the question from this evidence.`)], { signal }),
      );
      stats.tokens += usage(res);
      return { messages: [new AIMessage(typeof res.content === "string" ? res.content : "")], rounds: 1 };
    }
    const res = (await call((signal) => llmWithTools.invoke(s.messages, { signal }))) as AIMessage;
    stats.tokens += usage(res);
    const text = typeof res.content === "string" ? res.content : "";
    if (text.trim() && res.tool_calls?.length) emit({ t: "thought", text: text.trim().slice(0, 600) });
    return { messages: [res], rounds: 1 };
  };

  const route = (s: S) => {
    const last = s.messages[s.messages.length - 1] as AIMessage;
    if (last.tool_calls?.length && s.rounds <= MAX_TOOL_ROUNDS) return "tools";
    return o.mode === "review" ? "record" : END;
  };

  const record = async (s: S) => {
    const requested = (o.rows ?? []).map((r) => r.row);
    const sys = new SystemMessage(render("record_results.system", { reviewer_instruction: o.prompt }));
    const ask = new HumanMessage(render("record_results.instruction", {
      rows_json: JSON.stringify(o.rows ?? [], null, 1), transcript: transcript(s.messages), row_numbers: requested.join(", "),
    }));
    emit({ t: "status", text: "Writing the results into the sheet…" });
    let raw: unknown[] = [];
    try {
      const structured = llm.withStructuredOutput(ResultSchema, { name: "record_results", includeRaw: true });
      const out = await call((signal) => structured.invoke([sys, ask], { signal }));
      stats.tokens += usage(out.raw);
      raw = (out.parsed as z.infer<typeof ResultSchema> | null)?.results ?? [];
      if (!raw.length) throw new Error("empty structured output");
    } catch (e) {
      if (e instanceof AgentError && ["cancelled", "auth", "daily_limit", "model", "budget", "timeout"].includes(e.code)) throw e;
      const res = await call((signal) => llm.invoke([sys, new HumanMessage(`${ask.content}\nReply with only a JSON array like [{"row":1,"status":"Pass","evidence":"","observation":"","recommendation":""}].`)], { signal }));
      stats.tokens += usage(res);
      raw = parseJsonArray(typeof res.content === "string" ? res.content : "");
    }
    const { rows, dropped } = validateResults(raw, requested);
    if (dropped) emit({ t: "thought", text: `Ignored ${dropped} result(s) that did not match a requested row or an allowed status.` });
    emit({ t: "result", rows });
    return { results: rows };
  };

  const graph = new StateGraph(State)
    .addNode("agent", agent)
    .addNode("tools", new ToolNode(tools))
    .addNode("record", record)
    .addEdge(START, "agent")
    .addConditionalEdges("agent", route, ["tools", "record", END])
    .addEdge("tools", "agent")
    .addEdge("record", END)
    .compile();

  const messages: BaseMessage[] = [new SystemMessage(systemPrompt(o))];
  if (o.mode === "ask") {
    for (const h of (o.history ?? []).slice(-6)) messages.push(h.role === "user" ? new HumanMessage(h.content.slice(0, 2000)) : new AIMessage(h.content.slice(0, 2000)));
    messages.push(new HumanMessage((o.question ?? "").slice(0, AI.maxQuestionChars)));
  } else {
    messages.push(new HumanMessage("Start reviewing these rows now. Open the evidence you need first."));
  }

  try {
    const final = await graph.invoke({ messages }, { signal: runSignal, recursionLimit: AI.recursionLimit });
    if (o.mode === "ask") {
      const last = final.messages[final.messages.length - 1] as AIMessage;
      const text = typeof last.content === "string" ? last.content : "";
      emit({ t: "answer", text: text.trim() || "I couldn't put an answer together. Try asking more specifically." });
    }
  } catch (e) {
    if (e instanceof AgentError) throw e;
    if (o.signal?.aborted) throw new AgentError("Stopped.", "cancelled");
    if (runTimeout.aborted) throw new AgentError("This batch took too long and was stopped.", "timeout");
    if (/recursion/i.test(String((e as Error)?.message))) throw new AgentError("The agent used up its step limit for this batch.", "steps");
    const d = describeError(e);
    throw new AgentError(d.message, d.code);
  } finally {
    stats.ms = Date.now() - started;
  }
  return stats;
}
