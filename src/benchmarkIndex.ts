import { SHOWDOWNS, showdownPath } from "./showdowns";

/** Published rankings that each get their own page under /benchmarks/<id>. */
export const RANKING_PAGES = [
  {
    id: "quality",
    ranking: "overall",
    title: "General quality",
    detail: "Epoch Capabilities Index · top 10 models by combined benchmark score",
  },
  {
    id: "coding",
    ranking: "coding",
    title: "Coding",
    detail: "Terminal-Bench · share of coding tasks each model and agent solved",
  },
  {
    id: "value",
    ranking: "value",
    title: "Value for money",
    detail: "Terminal-Bench · tasks solved per $100 of reported spend",
  },
] as const;

export const PILOT_PAGE = {
  id: "coding-pilot",
  title: "LiteLLM coding pilot",
  detail: "Small-sample runs across coding agents · separate from the published benchmarks",
} as const;

export type BenchmarkEntry = {
  id: string;
  href: string;
  title: string;
  kind: "Published" | "Showdown" | "Pilot";
  detail: string;
  /** ISO date, for showdowns. */
  date?: string;
};

export const benchmarkPath = (id: string) => `/benchmarks/${id}`;

/** Every benchmark on /benchmarks, in display order: published rankings, showdowns (newest first), then the pilot. */
export function benchmarkEntries(): BenchmarkEntry[] {
  return [
    ...RANKING_PAGES.map((r) => ({
      id: r.id,
      href: benchmarkPath(r.id),
      title: r.title,
      kind: "Published" as const,
      detail: r.detail,
    })),
    ...SHOWDOWNS.map((s) => ({
      id: s.slug,
      href: showdownPath(s.slug),
      title: s.title,
      kind: "Showdown" as const,
      detail: `${s.rows.length} models · ${s.blurb}`,
      date: s.date,
    })),
    {
      id: PILOT_PAGE.id,
      href: benchmarkPath(PILOT_PAGE.id),
      title: PILOT_PAGE.title,
      kind: "Pilot" as const,
      detail: PILOT_PAGE.detail,
    },
  ];
}

/** The page a /benchmarks/<id> path shows, or null for the index or an unknown id. */
export function benchmarkDetail(pathname: string) {
  const id = pathname.replace(/\/$/, "").match(/^\/benchmarks\/([^/]+)$/)?.[1];
  if (!id) return null;
  if (id === PILOT_PAGE.id) return { kind: "pilot" as const, ...PILOT_PAGE };
  const r = RANKING_PAGES.find((p) => p.id === id);
  return r ? { kind: "ranking" as const, ...r } : null;
}
