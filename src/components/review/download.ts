"use client";
import { buildDownload, saveBlob } from "@/lib/sheet";
import { getWorkspace, summaryRows } from "@/lib/workspace";
import { getSettings } from "@/lib/settings";

export async function downloadFilled(model?: string, format?: "xlsx") {
  const ws = getWorkspace();
  if (!ws.sheet) return;
  const m = model ?? (getSettings().key ? getSettings().model : "Demo replay");
  const out = await buildDownload(ws.sheet, ws.results, ws.log, summaryRows(ws.sheet, ws.results, m), format);
  saveBlob(out.name, out.data, out.mime);
}
