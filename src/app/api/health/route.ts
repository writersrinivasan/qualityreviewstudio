import { liveVersions } from "@/lib/agent/prompts";
import { agentEnabled } from "@/lib/server/log";
import { AI } from "@/config/ai";
import pkg from "../../../../package.json";
import { connection } from "next/server";

/* Liveness + what is deployed (NFR-08; checklist OB-07, CI-10): app version, commit, prompt versions, kill-switch state. */
export async function GET() {
  await connection(); // read env at request time, not build time
  return Response.json({
    ok: true,
    version: pkg.version,
    commit: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? process.env.GIT_COMMIT ?? "local",
    agentEnabled: agentEnabled(),
    defaultModel: AI.defaultModel,
    prompts: liveVersions(),
  }, { headers: { "Cache-Control": "no-store" } });
}
