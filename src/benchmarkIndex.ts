import { showdownModelLab, showdownPath, showdownRows, type Showdown } from "./showdowns";

/** Views that open inside /benchmarks (?view=<id>); showdowns open their own pages. */
export const BENCHMARK_VIEWS = ["overall", "coding", "value", "coding-pilot"] as const;
export type BenchmarkView = (typeof BENCHMARK_VIEWS)[number];

/** One row on /benchmarks: a title you click into. */
export type BenchmarkEntry = {
  id: string;
  title: string;
  source: string;
  description: string;
  href: string;
  date?: string;
  /** Provider ids for the logos shown on the row, in alphabetical model order. */
  labs: string[];
};

export const benchmarkViewPath = (view: BenchmarkView) => `/benchmarks?view=${view}`;

export function readBenchmarkView(search: string): BenchmarkView | null {
  const view = new URLSearchParams(search).get("view");
  return (BENCHMARK_VIEWS as readonly string[]).includes(view ?? "")
    ? (view as BenchmarkView)
    : null;
}

const PUBLISHED: BenchmarkEntry[] = [
  {
    id: "overall",
    title: "General quality",
    source: "Epoch AI",
    description: "Epoch Capabilities Index: one combined score across many benchmarks.",
    href: benchmarkViewPath("overall"),
    labs: [],
  },
  {
    id: "coding",
    title: "Coding",
    source: "Terminal-Bench",
    description: "Share of terminal coding tasks each model and agent solved.",
    href: benchmarkViewPath("coding"),
    labs: [],
  },
  {
    id: "value",
    title: "Value for money",
    source: "Terminal-Bench",
    description: "Solved coding tasks per $100 of reported spend.",
    href: benchmarkViewPath("value"),
    labs: [],
  },
  {
    id: "coding-pilot",
    title: "LiteLLM coding pilot",
    source: "LiteLLM",
    description: "Small-sample runs across coding agents, kept separate from the published benchmarks.",
    href: benchmarkViewPath("coding-pilot"),
    labs: [],
  },
];

/** Published benchmarks first, then showdowns newest first. */
export function benchmarkEntries(showdowns: Showdown[]): BenchmarkEntry[] {
  return [
    ...PUBLISHED,
    ...showdowns.map((s) => ({
      id: `showdown-${s.slug}`,
      title: s.title,
      source: "LiteLLM showdown",
      description: s.blurb,
      href: showdownPath(s.slug),
      date: s.date,
      labs: [...new Set(showdownRows(s).map((r) => showdownModelLab(r.model)).filter(Boolean))],
    })),
  ];
}
