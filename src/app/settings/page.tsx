import type { Metadata } from "next";
import { PageHead } from "@/components/ui";
import { SettingsForm } from "./SettingsForm";

export const metadata: Metadata = { title: "Your Groq key · QA Review Studio" };

export default function SettingsPage() {
  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-8">
      <PageHead title="Bring your own key" sub="The review agent runs on Groq. Add your own free Groq API key and you can review any checklist sheet live. Without one, the workspace replays a recorded expert run." />
      <SettingsForm />
    </div>
  );
}
