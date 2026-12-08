"use client";
import { useState, useSyncExternalStore } from "react";
import clsx from "clsx";
import { CheckCircle2, ExternalLink, Eye, EyeOff, KeyRound, Loader2, ShieldCheck, Trash2, XCircle } from "lucide-react";
import { maskKey, PREFERRED_MODELS, saveSettings, useSettings } from "@/lib/settings";
import { btnGhost, btnPrimary, Card } from "@/components/ui";

const useMounted = () => useSyncExternalStore(() => () => {}, () => true, () => false);

export function SettingsForm() {
  const st = useSettings();
  const mounted = useMounted();
  const [draft, setDraft] = useState("");
  const [show, setShow] = useState(false);
  const [check, setCheck] = useState<{ state: "idle" | "busy" | "ok" | "bad"; text?: string }>({ state: "idle" });

  const test = async (key: string) => {
    setCheck({ state: "busy" });
    try {
      const r = await fetch("/api/key-check", { method: "POST", headers: { "x-groq-key": key } });
      const j = await r.json();
      if (j.ok) {
        const models: string[] = j.models;
        const model = models.includes(st.model) ? st.model : PREFERRED_MODELS.find((m) => models.includes(m)) ?? models[0] ?? st.model;
        saveSettings({ key, models, model, verified: true });
        setDraft("");
        setCheck({ state: "ok", text: `Key works. ${models.length} chat models are available to you.` });
      } else {
        setCheck({ state: "bad", text: j.error || "Groq did not accept this key." });
      }
    } catch {
      setCheck({ state: "bad", text: "Could not reach the server to test the key." });
    }
  };

  const models = st.models.length ? [...PREFERRED_MODELS.filter((m) => st.models.includes(m)), ...st.models.filter((m) => !PREFERRED_MODELS.includes(m))] : PREFERRED_MODELS;

  if (!mounted) return <Card className="h-80 animate-pulse p-6"><span /></Card>;

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
      <Card className="space-y-6 p-6">
        <div className="flex items-center gap-3">
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-gradient-to-br from-emerald-400 to-teal-500 text-white"><KeyRound size={21} /></span>
          <div>
            <h2 className="text-[19px] font-bold text-slate-900">Groq API key</h2>
            <p className="text-[14px] text-slate-500">{st.key ? <>Saved in this browser: <span className="font-mono">{maskKey(st.key)}</span></> : "No key yet. The workspace runs in demo mode."}</p>
          </div>
        </div>

        <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); if (draft.trim()) test(draft.trim()); }}>
          <label htmlFor="key" className="block text-[15px] font-semibold text-slate-800">{st.key ? "Replace the key" : "Paste your key"}</label>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <input id="key" type={show ? "text" : "password"} value={draft} onChange={(e) => setDraft(e.target.value)} autoComplete="off" spellCheck={false}
                placeholder="gsk_…" className="h-12 w-full rounded-xl bg-slate-50 px-4 pr-12 font-mono text-[15px] outline-none ring-1 ring-slate-300 focus:bg-white focus:ring-2 focus:ring-blue-500" />
              <button type="button" onClick={() => setShow((v) => !v)} aria-label={show ? "Hide key" : "Show key"} className="absolute right-1 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-lg text-slate-500 hover:bg-slate-100">
                {show ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            <button className={btnPrimary} disabled={!draft.trim() || check.state === "busy"}>
              {check.state === "busy" ? <Loader2 size={17} className="animate-spin" /> : <CheckCircle2 size={17} />} Test and save
            </button>
          </div>
          <label className="flex min-h-11 cursor-pointer items-start gap-3 py-1 text-[15px] text-slate-700">
            <input type="checkbox" checked={st.remember} onChange={(e) => saveSettings({ remember: e.target.checked })} className="mt-0.5 h-5 w-5 shrink-0 accent-blue-600" />
            <span>Remember the key on this computer<span className="block text-[13.5px] text-slate-500">Leave unticked on a shared computer: the key is then forgotten when you close the tab.</span></span>
          </label>
          {check.state === "ok" && <p className="flex items-center gap-2 rounded-xl bg-emerald-50 px-4 py-3 text-[15px] text-emerald-800 ring-1 ring-emerald-200"><CheckCircle2 size={18} /> {check.text}</p>}
          {check.state === "bad" && <p className="flex items-center gap-2 rounded-xl bg-rose-50 px-4 py-3 text-[15px] text-rose-700 ring-1 ring-rose-200"><XCircle size={18} /> {check.text}</p>}
        </form>

        {st.key && (
          <div className="flex flex-wrap gap-2">
            <button className={btnGhost} onClick={() => test(st.key)} disabled={check.state === "busy"}>Test the saved key again</button>
            <button className={clsx(btnGhost, "text-rose-700")} onClick={() => { saveSettings({ key: "", verified: false, models: [] }); setCheck({ state: "idle" }); }}><Trash2 size={16} /> Remove key</button>
          </div>
        )}

        <hr className="border-slate-200" />

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="model" className="block text-[15px] font-semibold text-slate-800">Model</label>
            <select id="model" value={st.model} onChange={(e) => saveSettings({ model: e.target.value })}
              className="mt-2 h-12 w-full rounded-xl bg-white px-3 text-[15px] ring-1 ring-slate-300 outline-none focus:ring-2 focus:ring-blue-500">
              {models.map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
            <p className="mt-1.5 text-[13.5px] text-slate-500">llama-3.3-70b-versatile is the tested default. If you hit the daily limit, switch to another model: each has its own allowance.</p>
          </div>
          <div>
            <label htmlFor="batch" className="block text-[15px] font-semibold text-slate-800">Rows per agent call: {st.batch}</label>
            <input id="batch" type="range" min={1} max={8} value={st.batch} onChange={(e) => saveSettings({ batch: Number(e.target.value) })} className="mt-4 w-full accent-blue-600" />
            <p className="mt-1.5 text-[13.5px] text-slate-500">Smaller batches give the agent more attention per row and stay under free-tier limits. 3 to 4 works best.</p>
          </div>
        </div>
      </Card>

      <div className="space-y-6">
        <Card className="space-y-3 bg-gradient-to-br from-blue-600 to-indigo-700 p-6 text-white">
          <h2 className="text-[19px] font-bold">Get a free key in two minutes</h2>
          <ol className="list-decimal space-y-1.5 pl-5 text-[15px] text-blue-50">
            <li>Open the Groq console and sign in with Google or email.</li>
            <li>Choose <b>API Keys</b>, then <b>Create API Key</b>.</li>
            <li>Copy the key (it starts with <span className="font-mono">gsk_</span>) and paste it here.</li>
          </ol>
          <a href="https://console.groq.com/keys" target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-white px-4 font-semibold text-blue-700 hover:bg-blue-50">
            Open console.groq.com <ExternalLink size={15} />
          </a>
        </Card>
        <Card className="space-y-3 p-6">
          <h2 className="flex items-center gap-2 text-[17px] font-bold text-slate-900"><ShieldCheck className="text-emerald-600" size={20} /> Where your key goes</h2>
          <ul className="list-disc space-y-1.5 pl-5 text-[14.5px] text-slate-600">
            <li>It is stored only in this browser, never on the studio’s server.</li>
            <li>Each review sends it with that one request; the server passes it to Groq and does not store or log it.</li>
            <li>Only simulated training data is sent to the model. Never paste real customer data into this sandbox.</li>
            <li>Use a personal key for training only, and delete it in the Groq console after the workshop if you like.</li>
          </ul>
        </Card>
      </div>
    </div>
  );
}
