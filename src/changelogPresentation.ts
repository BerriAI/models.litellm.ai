import {
  fieldLabel,
  fieldValue,
  priceDelta,
  type CatalogUpdate,
  type ChangedListing,
  type FieldChange,
} from "./discoveryChangelog.js";
import { humanizeModelId } from "./modelMeta.js";
import { modelRegions } from "./modelRegions.js";
import { getProviderDisplayName } from "./providerNames.js";

export interface ChangelogItem extends CatalogUpdate {
  providerName: string;
  headline: string;
  lines: string[];
}
const labels: Record<string, string> = {
  search_context_cost_per_query: "Web search",
  input_cost_per_token: "Input",
  output_cost_per_token: "Output",
  cache_read_input_token_cost: "Cached input",
  cache_creation_input_token_cost: "Cache write",
  max_input_tokens: "Input context",
  max_output_tokens: "Max output",
  max_tokens: "Context",
  supports_function_calling: "Tool calling",
  supports_parallel_function_calling: "Parallel tool calling",
  supports_vision: "Vision",
  supports_reasoning: "Reasoning",
  supports_web_search: "Web search",
  supports_tool_choice: "Tool choice",
  supports_prompt_caching: "Prompt caching",
  deprecation_date: "Deprecation date",
  catalog_listing: "Listing",
};
function conciseLabel(field: string): string {
  if (labels[field]) return labels[field];
  for (const base of [
    "cache_creation_input_token_cost",
    "cache_read_input_token_cost",
    "input_cost_per_token",
    "output_cost_per_token",
  ]) {
    if (!field.startsWith(base + "_")) continue;
    const suffix = field.slice(base.length + 1);
    const label = labels[base];
    if (suffix === "batches") return `Batch ${label.toLowerCase()}`;
    if (suffix === "flex") return `Flex ${label.toLowerCase()}`;
    if (suffix === "priority") return `Priority ${label.toLowerCase()}`;
    return `${label} (${suffix.replace(/_/g, " ")})`;
  }
  return fieldLabel(field);
}
export function changeLine(change: FieldChange): string {
  const { field, before, after } = change;
  const label = conciseLabel(field);
  if (
    field.includes("cost") &&
    ((before && typeof before === "object") ||
      (after && typeof after === "object")) &&
    !Array.isArray(before) &&
    !Array.isArray(after)
  ) {
    const old = (before ?? {}) as Record<string, unknown>,
      next = (after ?? {}) as Record<string, unknown>;
    const keys = [...new Set([...Object.keys(old), ...Object.keys(next)])];
    const changed = keys.filter(
      (key) => JSON.stringify(old[key]) !== JSON.stringify(next[key]),
    );
    const lines = changed.map((key) =>
      changeLine({ field, before: old[key] ?? null, after: next[key] ?? null }),
    );
    if (lines.length && lines.every((line) => line === lines[0]))
      return lines[0];
    return lines
      .map(
        (line, i) =>
          `${line} (${changed[i].replace(/search_context_size_/g, "").replace(/_/g, " ")})`,
      )
      .join("; ");
  }
  const price = (value: unknown) => {
    const text = fieldValue(field, value);
    const unit = /_per_(query|image|second|minute|request)(?:_|$)/.exec(
      field,
    )?.[1];
    return unit && !text.includes(" / ") ? `${text} / ${unit}` : text;
  };
  if (
    field.includes("cost") &&
    (typeof before === "number" || before == null) &&
    (typeof after === "number" || after == null)
  ) {
    if (after == null) return `${label} price removed`;
    if (before == null) return `${label} price added: ${price(after)}`;
    const a = price(before),
      b = price(after);
    const unit = b.includes(" / ") ? b.slice(b.indexOf(" / ")) : "";
    const direction =
      Number(after) < Number(before) ? "decreased" : "increased";
    return `${label} ${direction} ${a.replace(unit, "")} → ${b.replace(unit, "")} (${priceDelta(change)})${unit}`;
  }
  if (field.startsWith("supports_") && typeof after === "boolean")
    return `${label} ${after ? "enabled" : "disabled"}`;
  if (after == null) return `${label} removed`;
  const value = (v: unknown) =>
    typeof v === "number" && !field.includes("cost")
      ? new Intl.NumberFormat("en-US").format(v)
      : Array.isArray(v)
        ? v.join(", ")
        : fieldValue(field, v);
  return before == null
    ? `${label} added: ${value(after)}`
    : `${label}: ${value(before)} → ${value(after)}`;
}

function additionText(
  kind: "model" | "provider",
  entries: ChangedListing[],
  provider: string,
): { headline: string; lines: string[] } {
  const n = entries.length;
  const headline =
    kind === "provider"
      ? `${provider} added with ${n} ${n === 1 ? "model" : "models"}`
      : n === 1
        ? `${entries[0].name} added on ${provider}`
        : `${n} models added on ${provider}`;
  const lines =
    n === 1
      ? []
      : [
          entries
            .slice(0, 3)
            .map((e) => e.name)
            .join(", ") + (n > 3 ? ` +${n - 3} more` : ""),
        ];
  return { headline, lines };
}

export function changelogItems(
  updates: CatalogUpdate[],
  names: Record<string, string>,
): ChangelogItem[] {
  const newProviders = new Set(
    updates
      .filter((u) => u.kind === "provider")
      .map((u) => `${u.source}:${u.provider}`),
  );
  const items = updates.flatMap((update) => {
    const hub = update.provider.startsWith("vertex_ai")
      ? "vertex_ai"
      : update.provider;
    const provider = names[hub] ?? getProviderDisplayName(hub);
    if (
      update.kind === "model" &&
      newProviders.has(`${update.source}:${update.provider}`)
    )
      return [];
    if (update.kind === "provider")
      return [
        {
          ...update,
          providerName: provider,
          ...additionText(update.kind, update.entries, provider),
        },
      ];
    const sellerName = (entry: ChangedListing) =>
      govCloudLabel(update.provider, entry.modelId) ?? provider;
    if (update.kind === "model") {
      const bySeller = new Map<string, ChangedListing[]>();
      for (const entry of update.entries) {
        const seller = sellerName(entry);
        bySeller.set(seller, [...(bySeller.get(seller) ?? []), entry]);
      }
      return [...bySeller].map(([seller, entries]) => ({
        ...update,
        id:
          bySeller.size === 1 || seller === provider
            ? update.id
            : `${update.id}:${govCloud(update.provider, entries[0].modelId)}`,
        providerName: seller,
        entries,
        ...additionText("model", entries, seller),
      }));
    }
    return update.entries.map((entry) => {
      const seller = sellerName(entry);
      const ordered = [...entry.changes].sort((a, b) => {
        const rank = (field: string) =>
          field === "input_cost_per_token"
            ? 0
            : field === "output_cost_per_token"
              ? 1
              : 2;
        return rank(a.field) - rank(b.field);
      });
      return {
        ...update,
        id: `${update.id}:${encodeURIComponent(entry.modelId)}`,
        providerName: seller,
        entries: [entry],
        headline: `${entry.name} on ${seller}`,
        lines: ordered.map(changeLine),
      };
    });
  });
  // Collapse aliases/regions only when the model name, provider, commit AND exact
  // changes agree. Different prices must always remain separate entries.
  const grouped = new Map<string, ChangelogItem>();
  for (const item of items) {
    const key = [
      item.source,
      item.provider,
      item.kind,
      item.headline,
      JSON.stringify(item.entries[0]?.changes),
    ].join("|");
    const match = grouped.get(key);
    if (match && item.kind !== "model" && item.kind !== "provider")
      match.entries.push(...item.entries);
    else grouped.set(key, item);
  }
  return [...grouped.values()];
}

export const rssTitle = (item: ChangelogItem) =>
  item.lines.length && item.kind !== "model" && item.kind !== "provider"
    ? `${item.headline}: ${item.lines[0]}`
    : item.headline;
/** One RSS `<item>`, however many catalog changes it stands for. */
export interface FeedEntry {
  id: string;
  link: string;
  timestamp: string;
  category: string;
  title: string;
  body: string;
}
export const feedEntry = (item: ChangelogItem): FeedEntry => ({
  id: item.id,
  link: item.source,
  timestamp: item.timestamp,
  category: item.kind,
  title: rssTitle(item),
  body: [...item.lines, ...item.entries.map((e) => e.modelId)].join("\n"),
});
/** Slack's RSS app cuts an item body around 500 characters, so a digest stops listing before that. */
export const DIGEST_BODY_LIMIT = 480;
const kindRank: Record<string, number> = {
  provider: 0,
  model: 0,
  price: 1,
  capability: 2,
  deprecation: 3,
  metadata: 4,
};
interface DigestBullet {
  text: string;
  added: number;
  providerName: string;
}
function digestBullets(items: ChangelogItem[]): DigestBullet[] {
  const bullets = new Map<string, DigestBullet>();
  for (const item of [...items].sort(
    (a, b) => kindRank[a.kind] - kindRank[b.kind],
  )) {
    if (item.kind === "provider") {
      const n = item.entries.length;
      bullets.set(`provider|${item.provider}`, {
        text: `${item.providerName} added with ${n} ${n === 1 ? "model" : "models"}`,
        added: n,
        providerName: item.providerName,
      });
      continue;
    }
    const note = item.kind === "model" ? "" : item.lines.join(", ");
    for (const name of new Set(item.entries.map((e) => e.name))) {
      const key = `${item.provider}|${item.providerName}|${name}`;
      const match = bullets.get(key);
      if (match && note) match.text += `, ${note}`;
      else if (!match)
        bullets.set(key, {
          text:
            item.kind === "model"
              ? `${name} added on ${item.providerName}`
              : `${name} on ${item.providerName}: ${note}`,
          added: item.kind === "model" ? 1 : 0,
          providerName: item.providerName,
        });
    }
  }
  return [...bullets.values()];
}
function digestTitle(bullets: DigestBullet[]): string {
  const added = bullets.reduce((sum, b) => sum + b.added, 0);
  const updated = bullets.filter((b) => !b.added).length;
  const providers = [...new Set(bullets.map((b) => b.providerName))];
  const where =
    providers.length > 3
      ? `${providers.length} providers`
      : providers.join(", ");
  const counts = [
    added ? `${added} ${added === 1 ? "model" : "models"} added` : "",
    updated
      ? added
        ? `${updated} updated`
        : `${updated} ${updated === 1 ? "model" : "models"} updated`
      : "",
  ].filter(Boolean);
  return `${counts.join(", ")} on ${where}`;
}
const WINDOW_UNITS: Record<string, number> = {
  m: 60_000,
  h: 3_600_000,
  d: 86_400_000,
};
/** `30m`, `1h`, `4h`, `1d`: the span of one time-window digest in milliseconds, null for `commit`. */
export function digestWindow(digest: string): number | null {
  const match = /^([1-9]\d*)([mhd])$/.exec(digest);
  return match ? Number(match[1]) * WINDOW_UNITS[match[2]] : null;
}
const CHANGELOG_PAGE =
  "https://models.litellm.ai/changelog?utm_source=rss&utm_medium=feed&utm_campaign=changelog";
/**
 * One feed item per catalog commit, or per clock-aligned time window when
 * `digest` is a span like `1h`: a counts headline and a bullet per model, cut
 * to fit a Slack post. A window still open at `now` (the time the catalog
 * snapshot was taken) is left out so readers never post a partial one.
 */
export function digestFeedEntries(
  items: ChangelogItem[],
  digest = "commit",
  now = Date.now(),
): FeedEntry[] {
  const window = digestWindow(digest);
  const groups = new Map<string, ChangelogItem[]>();
  for (const item of items) {
    const start = window
      ? Math.floor(Date.parse(item.timestamp) / window) * window
      : 0;
    if (window && start + window > now) continue;
    const key = window ? String(start) : item.source;
    groups.set(key, [...(groups.get(key) ?? []), item]);
  }
  return [...groups].map(([key, commitItems]) => {
    const bullets = digestBullets(commitItems);
    const sha = commitItems[0].source.split("/").pop() ?? "";
    const start = window ? Number(key) : 0;
    const commits = new Set(commitItems.map((item) => item.source));
    const shown: string[] = [];
    let length = 0;
    for (const bullet of bullets) {
      const line = `• ${bullet.text}`;
      if (shown.length && length + line.length + 1 > DIGEST_BODY_LIMIT) break;
      shown.push(line);
      length += line.length + 1;
    }
    const rest = bullets.length - shown.length;
    return {
      id: window
        ? `digest:${digest}:${new Date(start).toISOString()}`
        : `digest:${sha}`,
      link: commits.size === 1 ? commitItems[0].source : CHANGELOG_PAGE,
      timestamp: window
        ? new Date(start + window).toISOString()
        : commitItems[0].timestamp,
      category: "digest",
      title: bullets.length === 1 ? bullets[0].text : digestTitle(bullets),
      body: [...shown, ...(rest ? [`• +${rest} more`] : [])].join("\n"),
    };
  });
}
const xml = (s: string) =>
  s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
export const FEED_URL = "https://models.litellm.ai/changelog.xml";
export interface FeedFilter {
  kinds: string[];
  /** Scope filter: only these providers' items, combined with `models` by AND. */
  providers: string[];
  /** Government clouds (`GOV_CLOUDS` ids): only their listings, ANDed with the rest. */
  clouds: string[];
  /** Hosting regions (`REGION_OPTIONS` keys): only listings hosted in any of them, ANDed with the rest. */
  regions: string[];
  /** Providers followed whole: every item on them posts. */
  all: string[];
  /**
   * Catalog ids or display names, each matched by `modelKey`, followed on
   * every provider, or `provider:model` entries followed on that provider only.
   */
  models: string[];
  /** "" for one item per change, "commit" for one per commit, or a span like "1h". */
  digest: string;
}
/** The digest choices the subscribe builder offers, in the order it shows them. */
export const DIGEST_OPTIONS = [
  { value: "", label: "Every change" },
  { value: "commit", label: "One post per catalog commit" },
  { value: "30m", label: "Every 30 minutes" },
  { value: "1h", label: "Hourly" },
  { value: "4h", label: "Every 4 hours" },
  { value: "1d", label: "Daily" },
];
const list = (value: string | null) =>
  (value ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
const digestOf = (value: string | null) =>
  value === "commit" || digestWindow(value ?? "") ? (value as string) : "";
/** `?kind=price,deprecation&all=anthropic&models=openai:gpt-5.1,gpt-5&digest=commit` as the feed reads it. */
export const feedFilter = (params: URLSearchParams): FeedFilter => ({
  kinds: list(params.get("kind")),
  providers: list(params.get("providers")),
  clouds: list(params.get("cloud")),
  regions: list(params.get("region")),
  all: list(params.get("all")),
  models: list(params.get("models")),
  digest: digestOf(params.get("digest")),
});
export const EMPTY_FILTER: FeedFilter = {
  kinds: [],
  providers: [],
  clouds: [],
  regions: [],
  all: [],
  models: [],
  digest: "",
};
/**
 * The feed URL for a filter, the one the subscribe builder shows and the one
 * a proxy's model list resolves to. Empty parts are left off so the plain
 * feed stays `/changelog.xml`.
 */
export function feedUrl(filter: FeedFilter): string {
  const part = (key: string, values: string[]) =>
    values.length
      ? [
          `${key}=${values.map((v) => encodeURIComponent(v).replace(/%2F/gi, "/").replace(/%3A/gi, ":").replace(/%40/gi, "@")).join(",")}`,
        ]
      : [];
  const query = [
    ...part("kind", filter.kinds),
    ...part("cloud", filter.clouds),
    ...part("region", filter.regions),
    ...part("all", filter.all),
    ...part("providers", filter.providers),
    ...part("models", filter.models),
    ...part("digest", filter.digest ? [filter.digest] : []),
  ].join("&");
  return query ? `${FEED_URL}?${query}` : FEED_URL;
}
const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
/**
 * What a `?models=` entry is compared on: the last path segment, slugged, so
 * `openai/gpt-5`, `gpt-5` and the proxy's `azure/gpt-5` all name the catalog's
 * `gpt-5`, and a Vertex `@20250929` version suffix is dropped the way
 * `humanizeModelId` drops it. The catalog id itself and the display name slug
 * also count.
 */
export const modelKey = (id: string) =>
  slug((id.split("/").pop() ?? id).replace(/@[^/]*$/, ""));
const VERSION_TAG = /-v\d+:\d+$|(?<=\d)-v\d+$/i;
/**
 * The catalog display name a pasted id stands for, so one entry follows the
 * model on every provider: `bedrock/anthropic.claude-sonnet-4-5-20250929-v1:0`
 * and `vertex_ai/claude-sonnet-4-5@20250929` both give `Claude Sonnet 4.5`.
 * Bedrock's `-v1:0` tag is dropped first, and so is a bare `-v1` after a
 * model version (`anthropic.claude-opus-4-6-v1`); `deepseek-v3` and
 * `claude-instant-v1` keep theirs. Text with spaces is already a name.
 */
export const modelName = (id: string) =>
  /\s/.test(id.trim())
    ? id.trim()
    : humanizeModelId(id.replace(VERSION_TAG, ""));
export const listingKeys = (entry: ChangedListing) =>
  new Set([
    modelKey(entry.modelId),
    slug(entry.modelId),
    slug(entry.name),
    slug(modelName(entry.modelId)),
  ]);
/** The query string the page's RSS link carries for its current tab and provider. */
export function feedQuery(kind: string, provider: string): string {
  const params = new URLSearchParams();
  if (kind !== "all") params.set("kind", kind);
  if (provider !== "all") params.set("providers", provider);
  const query = params.toString();
  return query ? `?${query}` : "";
}
/**
 * Whether a listing's `listingKeys` hit any followed model. A plain entry
 * matches on its `modelKey`; an entry with `*` is a wildcard over the slugged
 * keys, so `gpt-5*` follows GPT-5, GPT-5 Mini and GPT-5.1 and `*sonnet*` any
 * Sonnet and a bare `*` everything. Null when no model was asked for.
 */
/** A `*` entry with nothing around it (`*`, `**`) is the unfiltered feed. */
export function followsAll(models: string[]): boolean {
  return models.some(
    (m) => m.includes("*") && !m.split("*").map(slug).some(Boolean),
  );
}
export function modelMatcher(
  models: string[],
): ((keys: Iterable<string>) => boolean) | null {
  const exact = new Set(
    models.filter((m) => !m.includes("*")).map((m) => modelKey(m)),
  );
  const patterns = models
    .filter((m) => m.includes("*"))
    .map((m) => new RegExp(`^${m.split("*").map(slug).join(".*")}$`));
  if (!exact.size && !patterns.length) return null;
  return (keys) =>
    [...keys].some(
      (key) => exact.has(key) || patterns.some((re) => re.test(key)),
    );
}
/** The government clouds the builder offers, by the `?cloud=` id each writes. */
export const GOV_CLOUDS = [
  { id: "bedrock-gov", label: "AWS Bedrock GovCloud", provider: "bedrock" },
  { id: "azure-gov", label: "Azure Government", provider: "azure" },
];
/**
 * The government cloud a listing is sold in, read from its catalog id: a
 * `us-gov-west-1` or `us-gov` region segment before the model, or a model
 * that is a `us-gov.` inference profile. Bedrock's sibling providers
 * (`bedrock_converse`, `bedrock_mantle`) count as Bedrock.
 */
export function govCloud(provider: string, modelId: string): string | null {
  const segments = modelId.toLowerCase().split("/");
  const model = segments.pop() ?? "";
  if (
    !model.startsWith("us-gov.") &&
    !segments.some((s) => /^us-gov(-|$)/.test(s))
  )
    return null;
  return (
    GOV_CLOUDS.find((cloud) =>
      provider.toLowerCase().startsWith(cloud.provider),
    )?.id ?? null
  );
}
/** "Azure Government" or "AWS Bedrock GovCloud" for a listing sold there, else null. */
export const govCloudLabel = (provider: string, modelId: string) =>
  GOV_CLOUDS.find((cloud) => cloud.id === govCloud(provider, modelId))?.label ??
  null;
const SCOPED = /^([a-z0-9_-]+):(.+)$/i;
/**
 * A `?models=` entry of the form `openai:gpt-5.1` follows the model on that
 * one provider. A Bedrock id such as `anthropic.claude-sonnet-4-5-v1:0` has a
 * `.` before its colon, so it never reads as a scope.
 */
export function scopedModel(
  entry: string,
): { provider: string; model: string } | null {
  const match = SCOPED.exec(entry);
  return match ? { provider: match[1].toLowerCase(), model: match[2] } : null;
}
export const scopedEntry = (provider: string, model: string) =>
  `${provider}:${model}`;
/**
 * The items a filter posts. `kind` and the legacy `providers` scope are AND
 * filters; `all` and `models` are ORed: an item posts when its provider is
 * followed whole, one of its models is followed on that provider, or one of
 * its models is followed everywhere. With none of the three, everything posts.
 */
export function filterChangelogItems(
  items: ChangelogItem[],
  filter: FeedFilter,
): ChangelogItem[] {
  const everywhere: string[] = [];
  const perProvider = new Map<string, string[]>();
  for (const entry of filter.models) {
    const scoped = scopedModel(entry);
    if (!scoped) everywhere.push(entry);
    else
      perProvider.set(scoped.provider, [
        ...(perProvider.get(scoped.provider) ?? []),
        scoped.model,
      ]);
  }
  const followed = new Set(filter.all);
  const follows = followed.size + everywhere.length + perProvider.size > 0;
  const wanted = followsAll(everywhere) ? null : modelMatcher(everywhere);
  const onProvider = new Map(
    [...perProvider].map(([provider, models]) => [
      provider,
      followsAll(models) ? null : modelMatcher(models),
    ]),
  );
  return items.flatMap((item) => {
    if (
      (filter.kinds.length
        ? !filter.kinds.includes(item.kind)
        : item.kind === "metadata") ||
      (filter.providers.length && !filter.providers.includes(item.provider))
    )
      return [];
    const inGovCloud = filter.clouds.length
      ? item.entries.filter((entry) =>
          filter.clouds.includes(govCloud(item.provider, entry.modelId) ?? ""),
        )
      : item.entries;
    const inCloud = filter.regions.length
      ? inGovCloud.filter((entry) =>
          modelRegions({
            name: entry.modelId,
            litellm_provider: item.provider,
          }).some((region) => filter.regions.includes(region)),
        )
      : inGovCloud;
    // A new provider narrowed to the models a reader follows reads as those
    // models being added, not as the whole provider arriving.
    const narrowed = (
      entries: ChangedListing[],
      byModel: boolean,
    ): ChangelogItem[] =>
      !entries.length
        ? []
        : !byModel && entries.length === item.entries.length
          ? [item]
          : item.kind === "model" || item.kind === "provider"
            ? [
                {
                  ...item,
                  kind: "model" as const,
                  entries,
                  ...additionText("model", entries, item.providerName),
                },
              ]
            : [{ ...item, entries }];
    const local = onProvider.get(item.provider);
    if (
      !follows ||
      followed.has(item.provider) ||
      (everywhere.length && !wanted) ||
      (onProvider.has(item.provider) && !local)
    )
      return narrowed(inCloud, false);
    return narrowed(
      inCloud.filter((entry) => {
        const keys = listingKeys(entry);
        return Boolean(wanted?.(keys) || local?.(keys));
      }),
      true,
    );
  });
}
export function changelogRss(
  items: FeedEntry[],
  generatedAt: string,
  selfUrl = FEED_URL,
): string {
  return `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>LiteLLM model changelog</title><link>https://models.litellm.ai/changelog</link><description>Model pricing, new models, providers, and capabilities from the LiteLLM catalog.</description><language>en-us</language><lastBuildDate>${new Date(generatedAt).toUTCString()}</lastBuildDate><atom:link href="${xml(selfUrl)}" rel="self" type="application/rss+xml"/>${items
    .map(
      (item) =>
        `<item><title>${xml(item.title)}</title><link>${xml(item.link)}</link><guid isPermaLink="false">${xml(item.id)}</guid><pubDate>${new Date(item.timestamp).toUTCString()}</pubDate><category>${xml(item.category)}</category><description>${xml(item.body)}</description></item>`,
    )
    .join("")}</channel></rss>\n`;
}
