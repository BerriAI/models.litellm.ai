/** Where a listing is hosted, read only from LiteLLM's own data: the region in the model id and `supported_regions`. */
export const REGION_OPTIONS = [
  { key: "us", label: "US" },
  { key: "us-gov", label: "US GovCloud" },
  { key: "ca", label: "Canada" },
  { key: "eu", label: "Europe" },
  { key: "apac", label: "Asia Pacific" },
  { key: "sa", label: "South America" },
  { key: "me", label: "Middle East" },
  { key: "af", label: "Africa" },
  { key: "global", label: "Global" },
] as const;

export type RegionKey = (typeof REGION_OPTIONS)[number]["key"];

const AREAS: Readonly<Record<string, RegionKey>> = {
  us: "us",
  "us-gov": "us-gov",
  ca: "ca",
  northamerica: "ca",
  eu: "eu",
  europe: "eu",
  ap: "apac",
  apac: "apac",
  asia: "apac",
  australia: "apac",
  au: "apac",
  jp: "apac",
  in: "apac",
  sa: "sa",
  southamerica: "sa",
  me: "me",
  il: "me",
  af: "af",
  africa: "af",
  global: "global",
  "global-standard": "global",
};

const CLOUD_REGION = /^([a-z]+(?:-gov)?)-[a-z]+-?\d+$/;
const BEDROCK_PROFILE = /^(us-gov|us|eu|apac|global|jp|au|ca|in)\./;

function cloudRegion(value: string): RegionKey | undefined {
  const match = CLOUD_REGION.exec(value);
  return match ? AREAS[match[1]] : undefined;
}

type RegionSource = {
  name: string;
  litellm_provider?: unknown;
  supported_regions?: unknown;
};

export function modelRegions(item: RegionSource): RegionKey[] {
  const found = new Set<RegionKey>();
  const segments = item.name.toLowerCase().split("/");
  segments.slice(1, -1).forEach((segment) => {
    const region = AREAS[segment] ?? cloudRegion(segment);
    if (region) found.add(region);
  });
  if (String(item.litellm_provider).startsWith("bedrock")) {
    const profile = BEDROCK_PROFILE.exec(segments[segments.length - 1]);
    if (profile) found.add(AREAS[profile[1]]);
    const first = segments.length > 1 ? cloudRegion(segments[0]) : undefined;
    if (first) found.add(first);
  }
  if (Array.isArray(item.supported_regions))
    for (const value of item.supported_regions) {
      const name = String(value).toLowerCase();
      const region = AREAS[name] ?? cloudRegion(name);
      if (region) found.add(region);
    }
  return [...found];
}

export function catalogRegions(items: readonly RegionSource[]) {
  const present = new Set(items.flatMap(modelRegions));
  return REGION_OPTIONS.filter(({ key }) => present.has(key));
}
