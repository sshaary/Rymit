import { THEMES_AR, THEMES_EN } from "./constants";
import type { Lang } from "./types";

export function uid(prefix = "id") {
  return `${prefix}_${Math.random().toString(16).slice(2)}_${Date.now().toString(16)}`;
}

export function clampText(s: string, max = 160) {
  const t = (s || "").trim();
  return t.length > max ? t.slice(0, max) : t;
}

export function safeJsonParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function dateKeyToday() {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

export function formatDateLatn(ms: number) {
  const d = new Date(ms);
  const pad = (n: number) => String(n).padStart(2, "0");
  const yyyy = d.getFullYear();
  const mm = pad(d.getMonth() + 1);
  const dd = pad(d.getDate());
  const hh = pad(d.getHours());
  const mi = pad(d.getMinutes());
  const ss = pad(d.getSeconds());
  return `${dd}/${mm}/${yyyy}, ${hh}:${mi}:${ss}`;
}

export function wordCount(s: string) {
  return (s || "").trim().split(/\s+/).filter(Boolean).length;
}

export function initials(name: string) {
  const parts = (name || "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  const a = parts[0]?.[0] ?? "U";
  const b = parts.length > 1 ? parts[parts.length - 1]?.[0] ?? "" : "";
  return (a + b).toUpperCase();
}

function stripPunctLatin(s: string) {
  return (s || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z'\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function stripArabic(s: string) {
  return (s || "")
    .trim()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
    .replace(/[^\u0600-\u06FF\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function lastWord(line: string, lang: Lang): string {
  const cleaned = lang === "ar" ? stripArabic(line) : stripPunctLatin(line);
  const parts = cleaned.split(/\s+/).filter(Boolean);
  return (parts[parts.length - 1] || "").toLowerCase();
}

function englishRhymeKey(word: string) {
  const w = (word || "").toLowerCase().replace(/[^a-z']/g, "");
  if (!w) return "";
  const vowels = "aeiouy";
  for (let i = w.length - 1; i >= 0; i--) {
    if (vowels.includes(w[i])) return w.slice(i);
  }
  return w.slice(-3);
}

function englishSlantKey(word: string) {
  const w = (word || "").toLowerCase().replace(/[^a-z']/g, "");
  if (!w) return "";

  const rules: Array<[RegExp, string]> = [
    [/(ew|ue|oo|u)$/i, "OO"],
    [/(ight|ite)$/i, "ITE"],
    [/(or|ore|our)$/i, "OR"],
    [/(air|are|ear)$/i, "AIR"],
    [/(ee|ea|ie|y)$/i, "EE"],
    [/(ay|ai)$/i, "AY"],
  ];

  for (const [re, rep] of rules) {
    if (re.test(w)) return rep;
  }

  return w.slice(-2).toUpperCase();
}

function arabicRhymeKey(word: string) {
  const w = stripArabic(word).replace(/\s+/g, "");
  if (!w) return "";
  return w.slice(-3);
}

function slantMatch(a: string, b: string) {
  const x = (a || "").toLowerCase();
  const y = (b || "").toLowerCase();
  if (!x || !y) return false;
  if (x.slice(-2) === y.slice(-2)) return true;
  if (x.length >= 3 && y.length >= 3 && x.slice(-1) === y.slice(-1)) return true;
  return false;
}

export function rhymeDecision(params: {
  line1: string;
  line2: string;
  lang: Lang;
  slant: boolean;
}): { ok: boolean; kind: "perfect" | "slant" | "none"; a: string; b: string; detail?: string } {
  const w1 = lastWord(params.line1, params.lang);
  const w2 = lastWord(params.line2, params.lang);

  const key1 = params.lang === "ar" ? arabicRhymeKey(w1) : englishRhymeKey(w1);
  const key2 = params.lang === "ar" ? arabicRhymeKey(w2) : englishRhymeKey(w2);

  if (!key1 || !key2) return { ok: false, kind: "none", a: w1, b: w2 };

  if (key1 === key2) {
    return {
      ok: true,
      kind: "perfect",
      a: w1,
      b: w2,
      detail: params.lang === "ar" ? "نهاية مطابقة" : `endings match: ${key1}`,
    };
  }

  if (params.slant) {
    if (params.lang === "en") {
      const s1 = englishSlantKey(w1);
      const s2 = englishSlantKey(w2);
      const ok = !!s1 && s1 === s2;
      return {
        ok,
        kind: ok ? "slant" : "none",
        a: w1,
        b: w2,
        detail: ok ? `slant family: ${s1}` : undefined,
      };
    }

    const ok = slantMatch(key1, key2) || slantMatch(w1, w2);
    return {
      ok,
      kind: ok ? "slant" : "none",
      a: w1,
      b: w2,
      detail: ok ? (params.lang === "ar" ? "تشابه في النهاية" : "loose ending match") : undefined,
    };
  }

  return { ok: false, kind: "none", a: w1, b: w2 };
}

export async function fileToSmallAvatarDataUrl(file: File): Promise<string> {
  const imgUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = reject;
      i.src = imgUrl;
    });

    const size = 96;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("No canvas context");

    const minSide = Math.min(img.width, img.height);
    const sx = (img.width - minSide) / 2;
    const sy = (img.height - minSide) / 2;
    ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);

    return canvas.toDataURL("image/jpeg", 0.72);
  } finally {
    URL.revokeObjectURL(imgUrl);
  }
}

export function pickThemeForToday(lang: Lang) {
  const key = dateKeyToday() + "|" + lang;
  let h = 0;
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0;
  const arr = lang === "ar" ? THEMES_AR : THEMES_EN;
  return arr[h % arr.length];
}
