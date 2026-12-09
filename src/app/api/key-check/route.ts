/* Checks a participant's Groq key by listing the models it can use. The key is not stored. */
export async function POST(req: Request) {
  const apiKey = req.headers.get("x-groq-key")?.trim();
  if (!apiKey) return Response.json({ ok: false, error: "No key provided" }, { status: 400 });
  try {
    const r = await fetch("https://api.groq.com/openai/v1/models", {
      headers: { Authorization: `Bearer ${apiKey}` },
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    if (r.status === 401) return Response.json({ ok: false, error: "Groq says this key is not valid." });
    if (!r.ok) return Response.json({ ok: false, error: `Groq answered with status ${r.status}. Try again in a minute.` });
    const data = (await r.json()) as { data?: { id: string; active?: boolean }[] };
    const models = (data.data ?? [])
      .filter((m) => m.active !== false && !/whisper|tts|guard|playai|distil|orpheus|compound|prompt-guard|safeguard/i.test(m.id))
      .map((m) => m.id)
      .sort();
    return Response.json({ ok: true, models });
  } catch {
    return Response.json({ ok: false, error: "Couldn't reach Groq from the server. Check the internet connection." });
  }
}
