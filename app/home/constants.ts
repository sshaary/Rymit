import type { MoodKey } from "./types";

export const MOODS: { key: MoodKey; label: string }[] = [
  { key: "neutral", label: "Neutral" },
  { key: "romantic", label: "Romantic" },
  { key: "funny", label: "Funny" },
  { key: "dramatic", label: "Dramatic" },
  { key: "sad", label: "Sad" },
  { key: "motivational", label: "Motivational" },
  { key: "angry", label: "Angry" },
  { key: "calm", label: "Calm" },
];

export const LS_KEY_USER = "rymit-user";
export const LS_KEY_AVATAR = "rymit-avatar";
export const LS_KEY_POSTS = "rymit-posts-v3";
export const LS_KEY_DUETS = "rymit-duets-v3";
export const LS_KEY_HIDE_DUETS = "rymit-hide-duets-v1";
export const LS_KEY_SCORES = "rymit-scores-v2";
export const LS_KEY_ATTEMPTS = "rymit-attempts-v2";

export const MAX_POSTS = 40;
export const MAX_DUETS = 80;

export const THEMES_EN = [
  "a lesson from a stranger - make it dramatic",
  "a small kindness that changed everything",
  "a late-night thought you couldn't forget",
  "a journey and a turning point",
  "a secret you finally told",
  "a funny mistake that became a story",
];

export const THEMES_AR = [
  "موقف صغير غيّر يومك",
  "فكرة جاءت في آخر الليل",
  "درس تعلمته من شخص غريب",
  "رحلة وبداية جديدة",
  "سرّ قلته أخيراً",
  "غلطة مضحكة صارت حكاية",
];
