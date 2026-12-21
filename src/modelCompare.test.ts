import { describe, expect, it } from "vitest";
import {
  COMPARE_MAX,
  compareGroups,
  parseCompareParam,
  toggleCompare,
} from "./modelCompare";

const sonnet = {
  name: "claude-sonnet-4",
  mode: "chat",
  litellm_provider: "anthropic",
  input_cost_per_token: 0.000003,
  output_cost_per_token: 0.000015,
  max_input_tokens: 200000,
  max_output_tokens: 64000,
  supports_vision: true,
  supports_function_calling: true,
};
const azure = {
  name: "azure/gpt-4o",
  mode: "chat",
  litellm_provider: "azure",
  input_cost_per_token: 0.0000025,
  output_cost_per_token: 0.00001,
  max_input_tokens: 128000,
  supports_vision: false,
  supports_reasoning: true,
};

const rowOf = (models: Parameters<typeof compareGroups>[0], label: string) =>
  compareGroups(models)
    .flatMap((group) => group.rows)
    .find((row) => row.label === label)?.values;

describe("toggleCompare", () => {
  it("adds, removes, and refuses a model past the limit", () => {
    const four = ["a", "b", "c", "d"];
    expect(four).toHaveLength(COMPARE_MAX);
    expect(toggleCompare(["a"], "b")).toEqual(["a", "b"]);
    expect(toggleCompare(["a", "b"], "a")).toEqual(["b"]);
    expect(toggleCompare(four, "e")).toEqual(four);
    expect(toggleCompare(four, "c")).toEqual(["a", "b", "d"]);
  });
});

describe("parseCompareParam", () => {
  it("reads a shared link, dropping blanks, repeats, and extras", () => {
    expect(parseCompareParam(null)).toEqual([]);
    expect(
      parseCompareParam("azure/gpt-4o, claude-sonnet-4,,azure/gpt-4o"),
    ).toEqual(["azure/gpt-4o", "claude-sonnet-4"]);
    expect(parseCompareParam("a,b,c,d,e")).toEqual(["a", "b", "c", "d"]);
  });
});

describe("compareGroups", () => {
  it("lines up prices, limits, and providers in the order the models were picked", () => {
    expect(rowOf([sonnet, azure], "Input")).toEqual(["$3.00/M", "$2.50/M"]);
    expect(rowOf([azure, sonnet], "Output")).toEqual(["$10.00/M", "$15.00/M"]);
    expect(rowOf([sonnet, azure], "Context window")).toEqual([
      "200,000 tokens",
      "128,000 tokens",
    ]);
    expect(rowOf([sonnet, azure], "Max output")).toEqual([
      "64,000 tokens",
      "—",
    ]);
    expect(rowOf([sonnet, azure], "Provider")).toEqual([
      "Anthropic",
      "Azure OpenAI",
    ]);
  });

  it("lists every capability any picked model reports and marks unreported ones as unknown", () => {
    expect(rowOf([sonnet, azure], "Vision")).toEqual(["Yes", "No"]);
    expect(rowOf([sonnet, azure], "Tool calling")).toEqual(["Yes", "—"]);
    expect(rowOf([sonnet, azure], "Reasoning")).toEqual(["—", "Yes"]);
    expect(rowOf([sonnet], "Reasoning")).toBeUndefined();
  });
});
