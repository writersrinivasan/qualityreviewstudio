import { readFileSync } from "node:fs";
import path from "node:path";

/**
 * Prompt library loader (server only). Purpose: load live prompts from /prompts by id, fill their
 * {{variables}} safely, and report which versions are live so every trace can be tagged.
 * Owner: AI engineer. See prompts/registry.json and docs/04-design/prompt-library.md.
 */

export interface PromptVar { name: string; source: string; trusted: boolean; max_length?: number }
export interface PromptEntry { id: string; version: number; file: string; status: "live" | "deprecated"; owner: string; description: string; variables: PromptVar[] }

const DIR = path.join(process.cwd(), "prompts");
let cache: { entries: PromptEntry[]; text: Record<string, string> } | null = null;

function load() {
  if (cache) return cache;
  const reg = JSON.parse(readFileSync(path.join(DIR, "registry.json"), "utf8")) as { prompts: PromptEntry[] };
  const text: Record<string, string> = {};
  for (const p of reg.prompts) text[`${p.id}@v${p.version}`] = readFileSync(path.join(DIR, p.file), "utf8");
  cache = { entries: reg.prompts, text };
  return cache;
}

export function registry(): PromptEntry[] {
  return load().entries;
}

/** e.g. ["review_agent.system@v1", …] for tagging logs and traces (OB-07). */
export function liveVersions(): string[] {
  return registry().filter((p) => p.status === "live").map((p) => `${p.id}@v${p.version}`);
}

/** Untrusted text must not be able to close our quoting or inject new placeholders. */
export function neutralise(value: string, max: number): string {
  return value.replace(/"""/g, "'''").replace(/\{\{|\}\}/g, "").slice(0, max);
}

/** Fills a live prompt. Unknown or missing variables are an error, so a broken template never reaches the model. */
export function render(id: string, vars: Record<string, string>): string {
  const { entries, text } = load();
  const entry = entries.find((p) => p.id === id && p.status === "live");
  if (!entry) throw new Error(`No live prompt with id ${id}`);
  let out = text[`${id}@v${entry.version}`];
  for (const v of entry.variables) {
    if (!(v.name in vars)) throw new Error(`Prompt ${id} needs variable ${v.name}`);
    const value = v.trusted ? vars[v.name] : neutralise(vars[v.name], v.max_length ?? 4000);
    out = out.split(`{{${v.name}}}`).join(value);
  }
  const left = out.match(/\{\{[a-z_]+\}\}/);
  if (left) throw new Error(`Prompt ${id} has an unfilled variable ${left[0]}`);
  return out.trim();
}
