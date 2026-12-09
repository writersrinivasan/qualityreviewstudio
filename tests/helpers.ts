import { readFileSync } from "node:fs";
import path from "node:path";
import type { RowRes } from "@/lib/sheet";
import type { Status } from "@/lib/data";

export const sample = (name: string) => path.join(__dirname, "..", "public", "samples", name);
export function fileFrom(p: string, name = path.basename(p), type = ""): File {
  const b = readFileSync(p);
  return new File([b], name, { type });
}
export function textFile(text: string, name: string): File {
  return new File([text], name, { type: "text/csv" });
}
const CYCLE: Status[] = ["P", "A", "F", "N"];
/** A result for every row, cycling through the four statuses. */
export function fakeResults(n: number): Record<number, RowRes> {
  const out: Record<number, RowRes> = {};
  for (let i = 0; i < n; i++) out[i] = { s: CYCLE[i % 4], ev: `doc-${i}`, ob: `Observation for row ${i + 1}.`, rec: `Fix ${i + 1}`, by: "ai" };
  return out;
}
export async function toBuffer(data: BlobPart): Promise<Buffer> {
  if (typeof data === "string") return Buffer.from(data);
  if (data instanceof ArrayBuffer) return Buffer.from(data);
  if (ArrayBuffer.isView(data)) return Buffer.from(data.buffer, data.byteOffset, data.byteLength);
  return Buffer.from(await (data as Blob).arrayBuffer());
}
