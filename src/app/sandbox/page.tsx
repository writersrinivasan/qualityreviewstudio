import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHead } from "@/components/ui";
import { Explorer } from "./Explorer";

export const metadata: Metadata = { title: "Sandbox explorer · QA Review Studio" };

export default function SandboxPage() {
  return (
    <div className="mx-auto max-w-[1400px] space-y-6 px-4 py-8 sm:px-8">
      <PageHead title="Sandbox explorer" sub="Everything the agent can see, open to you too. When the agent claims something, come here and check it: the repository, the 58 project documents, the live ClaimPilot app and its monitoring." />
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-white ring-1 ring-slate-200" />}>
        <Explorer />
      </Suspense>
    </div>
  );
}
