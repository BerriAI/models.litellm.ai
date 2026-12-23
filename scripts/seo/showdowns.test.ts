import { describe, expect, it } from "vitest";
import { SHOWDOWNS, showdownPath } from "../../src/showdowns";
import { pageKind } from "../../src/analyticsConfig";
import { showdownBody, showdownList } from "./showdowns";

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
    const list = showdownList(SHOWDOWNS);
    for (const s of SHOWDOWNS) {
      expect(list).toContain(`href="${showdownPath(s.slug)}"`);
      expect(showdownBody(s)).toContain('href="/benchmarks#showdowns"');
    }
    expect(list).not.toMatch(/\b(winner|best|better|fastest)\b/i);
    expect(showdownList([])).toBe("");
  });

  it("tracks showdown pages under their own kind", () => {
    expect(pageKind("/showdowns/2026-12-13-blind-rally")).toBe("showdown");
  });
});
