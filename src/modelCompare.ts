import { catalogCapabilities, reportedCapabilities } from "./modelCapabilities";
import { formatReleaseDate } from "./modelMeta";
import {
  displayChatCacheRead,
  displayChatCacheWrite,
  displayChatInputCost,
  displayChatOutputCost,
  isImagePricingMode,
  tableImageInputCost,
  tableImageOutputCost,
} from "./modelPresentation";
import { tokenLimitValue } from "./modelSearch";
import { getProviderDisplayName, modelProviderId } from "./providers";

export const COMPARE_MIN = 2;
export const COMPARE_MAX = 4;
export const COMPARE_PARAM = "compare";

export type CompareModel = {
  name: string;
  release_date?: string | null;
  [key: string]: unknown;
};

export type CompareRow = { label: string; values: string[] };
export type CompareGroup = { title: string; note?: string; rows: CompareRow[] };

/** Adds or removes a model, refusing a fifth one. */
export function toggleCompare(
  selected: readonly string[],
  name: string,
): string[] {
  if (selected.includes(name)) return selected.filter((n) => n !== name);
  return selected.length >= COMPARE_MAX ? [...selected] : [...selected, name];
}

/** Cost-map keys never contain commas, so a comma-separated list round-trips. */
export function parseCompareParam(value: string | null): string[] {
  return [
    ...new Set(
      (value ?? "")
        .split(",")
        .map((n) => n.trim())
        .filter(Boolean),
    ),
  ].slice(0, COMPARE_MAX);
}

const tokens = (value: unknown) => {
  const n = tokenLimitValue(value);
  return n == null ? "—" : `${n.toLocaleString("en-US")} tokens`;
};

const image = (m: CompareModel) =>
  isImagePricingMode(m.mode as string | undefined);

/** One row per field, one value per model, in the order the models were picked. */
export function compareGroups(models: readonly CompareModel[]): CompareGroup[] {
  const row = (
    label: string,
    value: (m: CompareModel) => string,
  ): CompareRow => ({ label, values: models.map(value) });
  const capabilities = catalogCapabilities(models);
  const reported = models.map(
    (m) => new Map(reportedCapabilities(m).map((c) => [c.key, c.supported])),
  );
  return [
    {
      title: "Pricing",
      note: "/M is per 1M tokens",
      rows: [
        row("Input", (m) =>
          image(m) ? tableImageInputCost(m) : displayChatInputCost(m),
        ),
        row("Output", (m) =>
          image(m) ? tableImageOutputCost(m) : displayChatOutputCost(m),
        ),
        row("Cache read", (m) => (image(m) ? "—" : displayChatCacheRead(m))),
        row("Cache write", (m) => (image(m) ? "—" : displayChatCacheWrite(m))),
      ],
    },
    {
      title: "Limits",
      rows: [
        row("Context window", (m) => tokens(m.max_input_tokens)),
        row("Max output", (m) => tokens(m.max_output_tokens)),
      ],
    },
    {
      title: "Model",
      rows: [
        row("Provider", (m) =>
          getProviderDisplayName(
            modelProviderId(m.litellm_provider as string, m.name),
          ),
        ),
        row("Mode", (m) =>
          typeof m.mode === "string" && m.mode
            ? m.mode.replace(/_/g, " ")
            : "—",
        ),
        row("Released", (m) => formatReleaseDate(m.release_date ?? null)),
      ],
    },
    ...(capabilities.length
      ? [
          {
            title: "Capabilities",
            note: "— means the price file does not say",
            rows: capabilities.map(({ key, label }) => ({
              label,
              values: reported.map((caps) =>
                caps.has(key) ? (caps.get(key) ? "Yes" : "No") : "—",
              ),
            })),
          },
        ]
      : []),
  ];
}
