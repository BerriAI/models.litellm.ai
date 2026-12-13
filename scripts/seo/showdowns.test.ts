import { describe, expect, it } from "vitest";
import { SHOWDOWNS, showdownPath } from "../../src/showdowns";
import { pageKind } from "../../src/analyticsConfig";
import { showdownBody, showdownHubBody, showdownList } from "./showdowns";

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

  it("links each showdown from /showdowns, and /showdowns from benchmarks", () => {
    const hub = showdownHubBody(SHOWDOWNS);
    for (const s of SHOWDOWNS) expect(hub).toContain(`href="${showdownPath(s.slug)}"`);
    expect(hub).not.toMatch(/\b(winner|best|better|fastest)\b/i);
    expect(showdownList(SHOWDOWNS)).toContain('href="/showdowns"');
    expect(showdownList([])).toBe("");
  });

  it("tracks showdown pages under their own kind", () => {
    expect(pageKind("/showdowns/2026-12-13-blind-rally")).toBe("showdown");
    expect(pageKind("/showdowns")).toBe("showdowns");
  });
});
