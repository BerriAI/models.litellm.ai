import { describe, expect, it } from "vitest";
import { SHOWDOWNS, showdownPath } from "../../src/showdowns";
import { pageKind } from "../../src/analyticsConfig";
import { showdownBody } from "./showdowns";
import { benchmarkDetail, benchmarkEntries } from "../../src/benchmarkIndex";

describe("showdowns", () => {
  it("gives every row one cell per column", () => {
    for (const s of SHOWDOWNS) for (const r of s.rows) expect(r.cells).toHaveLength(s.columns.length);
  });

  it("renders the video, every model and no verdict", () => {
    for (const s of SHOWDOWNS) {
      const body = showdownBody(s);
      expect(body).toContain(`src="${s.video}"`);
      for (const r of s.rows) expect(body).toContain(r.model);
      expect(body).not.toMatch(/\b(winner|best|better|fastest)\b/i);
    }
  });

  it("lists every showdown on /benchmarks and links each page back there", () => {
    const entries = benchmarkEntries();
    for (const s of SHOWDOWNS) {
      expect(entries.find((e) => e.id === s.slug)?.href).toBe(showdownPath(s.slug));
      expect(showdownBody(s)).toContain('href="/benchmarks"');
    }
    for (const e of entries) expect(`${e.title} ${e.detail}`).not.toMatch(/\b(winner|best|better|fastest)\b/i);
  });

  it("maps /benchmarks/<id> to its page and anything else to the list", () => {
    expect(benchmarkDetail("/benchmarks/quality")?.ranking).toBe("overall");
    expect(benchmarkDetail("/benchmarks/coding-pilot/")?.kind).toBe("pilot");
    expect(benchmarkDetail("/benchmarks")).toBeNull();
    expect(benchmarkDetail("/benchmarks/nope")).toBeNull();
    expect(pageKind("/benchmarks/coding")).toBe("benchmark");
  });

  it("describes Wildfire results without reusing Blind Rally's car metrics", () => {
    const wildfire = SHOWDOWNS.find((s) => s.slug === "2026-12-21-wildfire")!;
    const body = showdownBody(wildfire);
    expect(body).toContain("<th>Houses saved</th>");
    expect(body).toContain("<th>Acres burned</th>");
    expect(body).not.toContain("the distance where the car stopped");
  });

  it("tracks showdown pages under their own kind", () => {
    expect(pageKind("/showdowns/2026-12-13-blind-rally")).toBe("showdown");
  });
});
