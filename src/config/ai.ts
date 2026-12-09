/**
 * AI configuration: the one place for model, limits and budgets.
 * Owner: Tech lead. Changes go through a pull request and the eval gate (docs/07-evals/eval-plan.md).
 */
export const AI = {
  /** Default Groq model (ADR-003). Participants may pick another model their key supports. */
  defaultModel: "llama-3.3-70b-versatile",
  temperature: 0,

  /** Agent loop limits (NFR-03; checklist AR-06, OR-02). */
  maxToolRounds: 4,
  recursionLimit: 14,

  /** Time-outs (CD-06). The route's own limit is 300 s (maxDuration). */
  llmCallTimeoutMs: 60_000,
  runTimeoutMs: 240_000,

  /** Cost cap per agent call: one batch of rows (OR-02, OB-04). */
  maxTokensPerRun: 60_000,

  /** Retries (CD-06): rate limits wait and retry; malformed tool calls and time-outs retry once. */
  rateLimitRetries: 4,
  maxRateLimitWaitS: 65,

  /** Input limits (GR-01). */
  maxRowsPerRequest: 12,
  maxBodyBytes: 200_000,
  maxPromptChars: 2_000,
  maxQuestionChars: 2_000,
  maxCheckChars: 600,
  maxContextChars: 8_000,

  /** Abuse protection per server instance (GR-01). */
  requestsPerMinutePerClient: 30,
} as const;

/** Rough Groq on-demand prices in USD per million tokens, for cost estimates only (PL-06). */
export const PRICE_PER_MTOK: Record<string, { input: number; output: number }> = {
  "llama-3.3-70b-versatile": { input: 0.59, output: 0.79 },
  "openai/gpt-oss-120b": { input: 0.15, output: 0.75 },
  "openai/gpt-oss-20b": { input: 0.1, output: 0.5 },
  "meta-llama/llama-4-scout-17b-16e-instruct": { input: 0.11, output: 0.34 },
  "qwen/qwen3-32b": { input: 0.29, output: 0.59 },
};
