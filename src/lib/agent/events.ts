/* The event stream between the agent route and the browser (NDJSON, one event per line). Owner: Tech lead. */
export type ToolKind = "repo" | "file" | "doc" | "kb" | "dash" | "app";

export interface RowResult {
  row: number;
  status: "Pass" | "Partial" | "Fail" | "N/A";
  evidence: string;
  observation: string;
  recommendation: string;
}

export type AgentEvent =
  | { t: "status"; text: string }
  | { t: "thought"; text: string }
  | { t: "tool"; kind: ToolKind; label: string; ref?: string }
  | { t: "wait"; seconds: number; text: string }
  | { t: "result"; rows: RowResult[] }
  | { t: "answer"; text: string }
  | { t: "error"; text: string; code?: string }
  | { t: "done"; tokens?: number; requestId?: string };

export interface ReviewRow {
  row: number;
  id?: string;
  check: string;
  how_to_verify?: string;
  rule?: string;
  severity?: string;
}
