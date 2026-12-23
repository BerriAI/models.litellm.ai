import { describe, expect, it } from "vitest";
import { SHOWDOWNS, showdownModelLab, showdownPath, showdownRows } from "../../src/showdowns";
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

  it("links each showdown from /showdowns and lists each as a table on benchmarks", () => {
    const hub = showdownHubBody(SHOWDOWNS);
    const list = showdownList(SHOWDOWNS);
    for (const s of SHOWDOWNS) {
      expect(hub).toContain(`href="${showdownPath(s.slug)}"`);
      expect(list).toContain(`href="${showdownPath(s.slug)}"`);
      for (const r of s.rows) expect(list).toContain(`<td>${r.model}</td>`);
    }
    expect(hub).not.toMatch(/\b(winner|best|better|fastest)\b/i);
    expect(list).not.toMatch(/\b(winner|best|better|fastest)\b/i);
    expect(list).toContain('href="/showdowns"');
    expect(showdownList([])).toBe("");
  });

  it("lists showdown rows alphabetically, never by result", () => {
    for (const s of SHOWDOWNS) {
      const names = showdownRows(s).map((r) => r.model);
      expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)));
    }
  });

  it("finds a provider logo for each lab's model names", () => {
    expect(showdownModelLab("Claude Fable 5.2")).toBe("anthropic");
    expect(showdownModelLab("GPT-6.3 Astra")).toBe("openai");
    expect(showdownModelLab("Gemini 4 Neon")).toBe("gemini");
    expect(showdownModelLab("Grok 4.7")).toBe("xai");
    expect(showdownModelLab("Mistral Large 4")).toBe("mistral");
    expect(showdownModelLab("DeepSeek V4 Pro")).toBe("deepseek");
    expect(showdownModelLab("Kimi K3.1")).toBe("moonshot");
    expect(showdownModelLab("Unknown")).toBe("");
  });

  it("tracks showdown pages under their own kind", () => {
    expect(pageKind("/showdowns/2026-12-13-blind-rally")).toBe("showdown");
    expect(pageKind("/showdowns")).toBe("showdowns");
  });
});
