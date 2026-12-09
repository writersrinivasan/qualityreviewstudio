"use client";
import { buildDownload, saveBlob } from "@/lib/sheet";
import { getWorkspace } from "@/lib/workspace";
import { getSettings } from "@/lib/settings";

/** Gives the participant their own file back, filled in. format "xlsx" = an Excel copy of a PDF checklist. */
export async function downloadFilled(format?: "xlsx") {
  const ws = getWorkspace();
  if (!ws.sheet) return;
  const st = getSettings();
  const out = await buildDownload(ws.sheet, ws.results, format, st.key ? `AI review agent (${st.model})` : "AI review agent (demo replay)");
  saveBlob(out.name, out.data, out.mime);
}
