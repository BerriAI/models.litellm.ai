import { expect, it } from "vitest";
import { catalogRegions, modelRegions } from "./modelRegions";
import { searchCatalog, indexModels, searchModels } from "./modelSearch";

const noFilters = { provider: "", minInputTokens: null, minOutputTokens: null };

it.each([
  ["bedrock/eu-west-1/vendor.model-v1:0", "bedrock", undefined, ["eu"]],
  ["bedrock/us-gov-west-1/vendor.model-v1:0", "bedrock", undefined, ["us-gov"]],
  ["bedrock/ap-south-1/1-month-commitment/vendor.model", "bedrock", undefined, ["apac"]],
  ["bedrock/il-central-1/vendor.model", "bedrock_converse", undefined, ["me"]],
  ["eu.vendor.model-v1:0", "bedrock_converse", undefined, ["eu"]],
  ["us-gov.vendor.model-v1:0", "bedrock_converse", undefined, ["us-gov"]],
  ["jp.vendor.model-v1:0", "bedrock_converse", undefined, ["apac"]],
  ["global.vendor.model-v1", "bedrock", undefined, ["global"]],
  ["azure/eu/model", "azure", undefined, ["eu"]],
  ["azure/global-standard/model", "azure", undefined, ["global"]],
  ["vertex_ai/vendor/model", "vertex_ai", ["global", "us-south1"], ["global", "us"]],
  ["vertex_ai/vendor/model", "vertex_ai", ["europe-west4", "asia-northeast1"], ["eu", "apac"]],
  ["vendor.model-v1:0", "bedrock", undefined, []],
  ["us.vendor-model", "othercloud", undefined, []],
  ["eu/model", "eu", undefined, []],
  ["provider/model", "provider", "us-east-1", []],
])("reads the hosting region of %s", (name, litellm_provider, supported_regions, expected) => {
  expect(modelRegions({ name, litellm_provider, supported_regions })).toEqual(expected);
});

const entries = [
  { name: "bedrock/eu-central-1/vendor.orbit", display_name: "Orbit", litellm_provider: "bedrock" },
  { name: "us.vendor.orbit", display_name: "Orbit (US)", litellm_provider: "bedrock" },
  { name: "vertex_ai/orbit", display_name: "Orbit", litellm_provider: "vertex_ai", supported_regions: ["us-central1", "europe-west1"] },
  { name: "vendor/orbit", display_name: "Orbit", litellm_provider: "vendor" },
];

it("offers only the regions present in the catalog, in a fixed order", () => {
  expect(catalogRegions(entries).map(({ key }) => key)).toEqual(["us", "eu"]);
  expect(catalogRegions([entries[3]])).toEqual([]);
});

it("keeps listings hosted in any selected region and drops listings with no reported region", () => {
  const index = indexModels(entries);
  const find = (regions: ("us" | "eu" | "apac")[], query = "") =>
    searchModels(index, query, { ...noFilters, regions }).map((item) => item.name);
  expect(find(["eu"])).toEqual(["bedrock/eu-central-1/vendor.orbit", "vertex_ai/orbit"]);
  expect(find(["us"], "orbit").sort()).toEqual(["us.vendor.orbit", "vertex_ai/orbit"]);
  expect(find(["us", "eu"])).toHaveLength(3);
  expect(find(["apac"])).toEqual([]);
  expect(find([])).toHaveLength(4);
  expect(searchCatalog(index, "orbit", { ...noFilters, regions: ["eu"] }).hiddenCount).toBe(2);
});
