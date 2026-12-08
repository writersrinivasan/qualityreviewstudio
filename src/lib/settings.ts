"use client";
import { useSyncExternalStore } from "react";

/* Bring-your-own-key settings. The Groq key lives only in this browser:
   localStorage when "remember" is on, otherwise sessionStorage (cleared when the tab closes). */

export interface Settings {
  key: string;
  remember: boolean;
  model: string;
  batch: number;
  models: string[];
  verified: boolean;
}

export const PREFERRED_MODELS = [
  "llama-3.3-70b-versatile",
  "openai/gpt-oss-120b",
  "moonshotai/kimi-k2-instruct-0905",
  "moonshotai/kimi-k2-instruct",
  "meta-llama/llama-4-scout-17b-16e-instruct",
  "qwen/qwen3-32b",
  "openai/gpt-oss-20b",
];

const LS = "qa-studio-settings";
const KEY_LS = "qa-studio-groq-key";
const DEFAULTS: Settings = { key: "", remember: false, model: PREFERRED_MODELS[0], batch: 4, models: [], verified: false };

let cache: Settings | null = null;
const subs = new Set<() => void>();

function read(): Settings {
  if (cache) return cache;
  if (typeof window === "undefined") return DEFAULTS;
  let s = { ...DEFAULTS };
  try {
    s = { ...s, ...JSON.parse(localStorage.getItem(LS) || "{}") };
    s.key = localStorage.getItem(KEY_LS) || sessionStorage.getItem(KEY_LS) || "";
  } catch {}
  cache = s;
  return s;
}

export function saveSettings(patch: Partial<Settings>) {
  const next = { ...read(), ...patch };
  cache = next;
  try {
    const { key, ...rest } = next;
    localStorage.setItem(LS, JSON.stringify(rest));
    localStorage.removeItem(KEY_LS);
    sessionStorage.removeItem(KEY_LS);
    if (key) (next.remember ? localStorage : sessionStorage).setItem(KEY_LS, key);
  } catch {}
  subs.forEach((f) => f());
}

export function getSettings(): Settings {
  return read();
}

export function useSettings(): Settings {
  return useSyncExternalStore(
    (cb) => { subs.add(cb); return () => subs.delete(cb); },
    read,
    () => DEFAULTS,
  );
}

export function maskKey(k: string) {
  return k ? k.slice(0, 4) + "••••" + k.slice(-4) : "";
}
