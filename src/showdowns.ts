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
  /** What a table cell means, shown in the results table caption. */
  cellsMean: string;
  columns: string[];
  rows: { model: string; cells: string[]; note: string }[];
};

/** Newest first. */
export const SHOWDOWNS: Showdown[] = [...(data as Showdown[])].sort((a, b) =>
  b.date.localeCompare(a.date),
);

export const showdownPath = (slug: string) => `/showdowns/${slug}`;
