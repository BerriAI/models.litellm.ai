import data from "./showdowns.json";

/** One daily model showdown: a LiteLLM-run experiment, shown as outcomes only. */
export type Showdown = {
  slug: string;
  date: string;
  title: string;
  /** One sentence for the /showdowns list. */
  blurb: string;
  summary: string;
  method: string;
  video: string;
  poster: string;
  videoCaption: string;
  columns: string[];
  rows: { model: string; cells: string[]; note: string }[];
};

/** Newest first. */
export const SHOWDOWNS: Showdown[] = [...(data as Showdown[])].sort((a, b) =>
  b.date.localeCompare(a.date),
);

export const showdownPath = (slug: string) => `/showdowns/${slug}`;

const MODEL_LABS: [RegExp, string][] = [
  [/^claude\b/i, "anthropic"],
  [/^(gpt|o\d)\b/i, "openai"],
  [/^gemini\b/i, "gemini"],
  [/^grok\b/i, "xai"],
  [/^(mistral|codestral|magistral)\b/i, "mistral"],
  [/^deepseek\b/i, "deepseek"],
  [/^kimi\b/i, "moonshot"],
  [/^qwen\b/i, "dashscope"],
];

/** The provider id whose logo belongs next to a showdown model, or "" if unknown. */
export const showdownModelLab = (model: string) =>
  MODEL_LABS.find(([pattern]) => pattern.test(model.trim()))?.[1] ?? "";

/** Rows in a fixed alphabetical order, so a showdown table never reads as a ranking. */
export const showdownRows = (s: Showdown) =>
  [...s.rows].sort((a, b) => a.model.localeCompare(b.model));
