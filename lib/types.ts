export type Lang = "en" | "ar";

export type MoodKey =
  | "neutral"
  | "romantic"
  | "funny"
  | "dramatic"
  | "sad"
  | "motivational"
  | "angry"
  | "calm";

export type Post = {
  id: string;
  user: string;
  avatarDataUrl?: string;
  lang: Lang;
  mood: MoodKey;
  line1: string;
  line2: string;
  createdAt: number;
  likes: number;
  likedBy: string[];
};

export type Duet = {
  id: string;
  parentId: string;
  user: string;
  avatarDataUrl?: string;
  lang: Lang;
  mood: MoodKey;
  line1: string;
  line2: string;
  createdAt: number;
  likes: number;
  likedBy: string[];
};

export type StoredScalars = string | number | boolean | null;
export type StoredJson = StoredScalars | StoredJson[] | { [key: string]: StoredJson };
