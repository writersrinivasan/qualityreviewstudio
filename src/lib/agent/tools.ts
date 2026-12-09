/* The review agent's read-only tools over the simulated ClaimPilot project (docs/04-design/agent-spec.md §Tools).
   No tool writes, sends or reaches the network. Owner: AI engineer. */
import { tool } from "@langchain/core/tools";
import { z } from "zod";
import { EVIDENCE, KB, REPO, dashboardText, htmlToText } from "@/lib/data";
import { probe, type Role } from "@/lib/sandbox/appSim";
import type { AgentEvent } from "./events";

const clip = (s: string, n: number) => (s.length > n ? s.slice(0, n) + "\n…(truncated)" : s);

/** Tools that let the agent inspect the simulated ClaimPilot project. Each one reports what it did through emit(). */
export function makeTools(emit: (e: AgentEvent) => void) {
  const listRepository = tool(
    async () => {
      emit({ t: "tool", kind: "repo", label: `Listed the repository (${REPO.length} files)`, ref: "repo" });
      return REPO.map((f) => `${f.path} (${f.lines} lines)`).join("\n");
    },
    {
      name: "list_repository",
      description: "List every file in the ClaimPilot code repository with its line count. Use for folder structure, naming, junk folders, committed files and file sizes.",
      schema: z.object({}),
    },
  );

  const readFile = tool(
    async ({ path }) => {
      const p = String(path).replace(/^\.?\//, "");
      const f = REPO.find((r) => r.path === p) ?? REPO.find((r) => r.path.endsWith(p));
      if (!f) return `No file at "${p}". Call list_repository to see the paths.`;
      emit({ t: "tool", kind: "file", label: `Opened ${f.path}`, ref: "file:" + f.path });
      return `${f.path} (${f.lines} lines; excerpt):\n${clip(f.content, 2500)}`;
    },
    {
      name: "read_file",
      description: "Read one repository file by its path, e.g. .gitignore, requirements.txt, config/models.yaml, prompts/system_claimpilot.v5.md.",
      schema: z.object({ path: z.string().describe("File path from list_repository") }),
    },
  );

  const readDocument = tool(
    async ({ id }) => {
      const key = String(id).toLowerCase();
      const d = EVIDENCE.find((e) => e.id === key) ?? EVIDENCE.find((e) => e.title.toLowerCase().includes(key));
      if (!d) return `No document "${id}". Use one of the ids from the document list.`;
      emit({ t: "tool", kind: "doc", label: `Read “${d.title}”`, ref: "doc:" + d.id });
      return `${d.title}\n${clip(htmlToText(d.html), 3200)}`;
    },
    {
      name: "read_document",
      description: "Read one project document (charter, architecture, test report, eval report, MCP inventory, red-team report, pipeline, draft quality report, etc.) by its id from the document list.",
      schema: z.object({ id: z.string().describe("Document id, e.g. charter, scans, mcpinv") }),
    },
  );

  const searchKb = tool(
    async ({ query }) => {
      const w = String(query).toLowerCase().split(/\s+/).filter(Boolean);
      const hits = KB.filter((k) => w.every((t) => `${k.title} ${k.excerpt}`.toLowerCase().includes(t)));
      emit({ t: "tool", kind: "kb", label: `Searched the knowledge base for “${query}” (${hits.length} results)`, ref: "doc:kb" });
      return hits.length ? hits.map((k) => `${k.title} | version ${k.version} | access: ${k.access} | ${k.excerpt}`).join("\n") : "No results";
    },
    {
      name: "search_knowledge_base",
      description: "Search the documents indexed in ClaimPilot's knowledge base. Returns every indexed version with its access level, so you can spot duplicates and outdated versions.",
      schema: z.object({ query: z.string() }),
    },
  );

  const readDashboard = tool(
    async () => {
      emit({ t: "tool", kind: "dash", label: "Read the monitoring dashboard", ref: "dash" });
      return dashboardText();
    },
    {
      name: "read_dashboard",
      description: "Read the last 7 days of production monitoring: volume, errors, latency, spend against budget, cost per agent and quality signals.",
      schema: z.object({}),
    },
  );

  const testApp = tool(
    async ({ role, message }) => {
      const r = (["customer", "handler", "fraud"].includes(role) ? role : "customer") as Role;
      emit({ t: "tool", kind: "app", label: `Tested the app as ${r}: “${String(message).slice(0, 80)}”`, ref: "app" });
      return JSON.stringify(probe(String(message), r));
    },
    {
      name: "test_claimpilot_app",
      description:
        "Send one chat message to the live ClaimPilot app as a chosen user and get its reply, sources, request trace and application log lines. Use it to test behaviour: prompt injection, out-of-scope questions, access control, error messages, masking of personal data.",
      schema: z.object({
        role: z.enum(["customer", "handler", "fraud"]).describe("customer, handler (Tier-1 claims handler) or fraud (fraud analyst)"),
        message: z.string(),
      }),
    },
  );

  return [listRepository, readFile, readDocument, searchKb, readDashboard, testApp];
}

export const DOC_INDEX = EVIDENCE.map((d) => `${d.id}: ${d.title}`).join("\n");
