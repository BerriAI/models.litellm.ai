<script lang="ts">
  import { onMount } from "svelte";
  import PageHero from "./PageHero.svelte";
  import DiscoveryUpdates from "./DiscoveryUpdates.svelte";
  import CodingBenchmarks from "./CodingBenchmarks.svelte";
  import { track } from "./analytics";
  import { benchmarkDetail, benchmarkEntries } from "./benchmarkIndex";

  // /benchmarks is a list; each entry opens its own page (/benchmarks/<id> or /showdowns/<slug>).
  const detail = benchmarkDetail(window.location.pathname);
  const entries = benchmarkEntries();

  const shortDate = (iso: string) =>
    new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      timeZone: "UTC",
    });

  // Main sets the tab title after its children mount, so set the detail title on the next tick.
  onMount(() => {
    if (!detail) return;
    const id = setTimeout(() => {
      document.title = `${detail.title} | LiteLLM Benchmarks`;
    });
    return () => clearTimeout(id);
  });
</script>

<main class="benchmarks-page">
  {#if detail}
    <nav class="crumb" aria-label="Breadcrumb">
      <a href="/benchmarks">← Benchmarks</a>
    </nav>
    <header class="detail-head">
      <h1>{detail.title}</h1>
      <p>{detail.detail}</p>
    </header>
    {#if detail.kind === "ranking"}
      <DiscoveryUpdates rankingsOnly ranking={detail.ranking} />
    {:else}
      <CodingBenchmarks embedded showStandaloneLink={false} />
    {/if}
  {:else}
    <PageHero
      id="benchmarks"
      title="BENCHMARKS"
      description="Compare quality, coding, and cost. Then find a provider for your model."
    />
    <ul class="bench-list" aria-label="Benchmarks">
      {#each entries as entry (entry.id)}
        <li>
          <a
            href={entry.href}
            on:click={() =>
              track("Benchmark Opened", { benchmark: entry.id, kind: entry.kind })}
          >
            <span class="copy">
              <span class="title-line"
                ><strong>{entry.title}</strong><span class="kind"
                  >{entry.kind}</span
                ></span
              >
              <small
                >{#if entry.date}{shortDate(entry.date)} · {/if}{entry.detail}</small
              >
            </span>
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
  .bench-list {
    list-style: none;
    margin: 8px 0 0;
    padding: 0;
    border-top: 1px solid var(--hf-line);
  }
  .bench-list li {
    border-bottom: 1px solid var(--hf-line);
  }
  .bench-list a {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 16px;
    padding: 20px 0;
    color: inherit;
    text-decoration: none;
  }
  .bench-list a:hover strong,
  .bench-list a:focus-visible strong,
  .bench-list a:hover .arrow {
    color: var(--hf-accent);
  }
  .copy {
    display: grid;
    gap: 6px;
  }
  .title-line {
    display: flex;
    align-items: center;
    gap: 10px;
  }
  strong {
    font-size: 17px;
    font-weight: 600;
  }
  .kind {
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    color: var(--hf-muted);
    border: 1px solid var(--hf-line);
    border-radius: 999px;
    padding: 2px 8px;
  }
  small {
    color: var(--hf-muted);
    font-size: 13px;
    line-height: 1.5;
  }
  .arrow {
    color: var(--hf-muted);
    font-size: 18px;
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
    margin: 0;
    font-size: 32px;
    font-weight: 650;
    letter-spacing: -0.02em;
  }
  .detail-head p {
    margin: 8px 0 0;
    color: var(--hf-muted);
    font-size: 14px;
  }
</style>
