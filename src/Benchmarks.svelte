<script lang="ts">
  import { onMount } from "svelte";
  import PageHero from "./PageHero.svelte";
  import DiscoveryUpdates from "./DiscoveryUpdates.svelte";
  import CodingBenchmarks from "./CodingBenchmarks.svelte";
  import { SHOWDOWNS } from "./showdowns";
  import { getProviderLogo } from "./providers";
  import { track } from "./analytics";
  import {
    benchmarkEntries,
    readBenchmarkView,
    type BenchmarkEntry,
  } from "./benchmarkIndex";

  const entries = benchmarkEntries(SHOWDOWNS);
  let view = readBenchmarkView(window.location.search);
  $: current = view ? entries.find((e) => e.id === view) : undefined;

  const dateLabel = (date: string) =>
    new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      timeZone: "UTC",
    });

  function open(event: MouseEvent, entry: BenchmarkEntry) {
    track("Benchmark Opened", { benchmark: entry.id, source: "benchmarks" });
    const inApp = entry.href.startsWith("/benchmarks?");
    if (
      !inApp ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      event.button !== 0
    )
      return;
    event.preventDefault();
    window.history.pushState({ tab: "benchmarks" }, "", entry.href);
    view = readBenchmarkView(window.location.search);
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function back(event: MouseEvent) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0)
      return;
    event.preventDefault();
    window.history.pushState({ tab: "benchmarks" }, "", "/benchmarks");
    view = null;
  }

  onMount(() => {
    const sync = () => (view = readBenchmarkView(window.location.search));
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  });
</script>

<main class="benchmarks-page">
  {#if current}
    <nav class="crumb">
      <a href="/benchmarks" on:click={back}
        ><span aria-hidden="true">←</span> All benchmarks</a
      >
    </nav>
    <header class="detail-head">
      <h1>{current.title}</h1>
      <p><span class="source">{current.source}</span> {current.description}</p>
    </header>
    {#if view === "coding-pilot"}
      <CodingBenchmarks embedded showStandaloneLink={false} />
    {:else}
      {#key view}<DiscoveryUpdates rankingsOnly ranking={view} />{/key}
    {/if}
  {:else}
    <PageHero
      id="benchmarks"
      title="BENCHMARKS"
      description="Published benchmarks and LiteLLM's own runs. Open one to see the results."
    />
    <ul class="index" aria-label="Benchmarks">
      {#each entries as entry (entry.id)}
        <li>
          <a href={entry.href} on:click={(event) => open(event, entry)}>
            <span class="main">
              <strong>{entry.title}</strong>
              <span class="meta"
                ><span class="source">{entry.source}</span>{#if entry.date}<time
                    datetime={entry.date}>{dateLabel(entry.date)}</time
                  >{/if}</span
              >
              <small>{entry.description}</small>
            </span>
            {#if entry.labs.length}<span class="labs" aria-hidden="true"
                >{#each entry.labs as lab}{#if getProviderLogo(lab)}<img
                      src={getProviderLogo(lab)}
                      alt=""
                    />{/if}{/each}</span
              >{/if}
            <span class="arrow" aria-hidden="true">→</span>
          </a>
        </li>
      {/each}
    </ul>
  {/if}
</main>

<style>
  .benchmarks-page {
    max-width: var(--page-width);
    margin: auto;
    padding: 0 var(--page-gutter) 40px;
    color: var(--hf-ink);
  }
  .index {
    list-style: none;
    margin: 8px 0 0;
    padding: 0;
    border-top: 1px solid var(--hf-line);
  }
  .index a {
    display: flex;
    align-items: center;
    gap: 16px;
    padding: 18px 4px;
    border-bottom: 1px solid var(--hf-line);
    color: inherit;
    text-decoration: none;
  }
  .main {
    display: grid;
    gap: 4px;
    flex: 1;
    min-width: 0;
  }
  .main strong {
    font-size: 17px;
    font-weight: 600;
  }
  .index a:hover strong,
  .index a:focus-visible strong,
  .index a:hover .arrow {
    color: var(--hf-accent);
  }
  .meta {
    display: flex;
    gap: 10px;
    color: var(--hf-muted);
    font-size: 12px;
  }
  .source {
    font-weight: 600;
    letter-spacing: 0.02em;
    text-transform: uppercase;
    font-size: 11px;
    color: var(--hf-muted);
  }
  small {
    color: var(--hf-muted);
    font-size: 13px;
    line-height: 1.5;
  }
  .labs {
    display: flex;
    gap: 6px;
  }
  .labs img {
    width: 18px;
    height: 18px;
    object-fit: contain;
  }
  .arrow {
    color: var(--hf-muted);
  }
  .crumb {
    padding-top: 32px;
    font-size: 13px;
  }
  .crumb a {
    color: var(--hf-muted);
    text-decoration: none;
  }
  .crumb a:hover {
    color: var(--hf-accent);
  }
  .detail-head {
    margin: 12px 0 20px;
  }
  .detail-head h1 {
    font-size: 28px;
    font-weight: 600;
    letter-spacing: -0.01em;
  }
  .detail-head p {
    margin-top: 6px;
    color: var(--hf-muted);
    font-size: 14px;
  }
  .detail-head .source {
    margin-right: 8px;
  }
  @media (max-width: 640px) {
    .labs {
      display: none;
    }
  }
</style>
