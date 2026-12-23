<script lang="ts">
  import { SHOWDOWNS, showdownPath } from "./showdowns";
  import { track } from "./analytics";

  const shortDate = (iso: string) =>
    new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      timeZone: "UTC",
    });
</script>

{#if SHOWDOWNS.length}
  <section id="showdowns" class="showdowns" aria-labelledby="showdowns-title">
    <header>
      <h2 id="showdowns-title">Model showdowns</h2>
      <small
        >Single-run experiments LiteLLM runs on new models, each with a video
        and results</small
      >
    </header>
    <ul>
      {#each SHOWDOWNS as s (s.slug)}
        <li>
          <a
            href={showdownPath(s.slug)}
            on:click={() =>
              track("Showdown Opened", { showdown: s.slug, source: "benchmarks" })}
          >
            <span class="copy"
              ><strong>{s.title}</strong><small
                >{shortDate(s.date)} · {s.rows.length} models · {s.blurb}</small
              ></span
            ><span aria-hidden="true">→</span>
          </a>
        </li>
      {/each}
    </ul>
  </section>
{/if}

<style>
  .showdowns {
    margin-top: 12px;
    border-top: 1px solid var(--hf-line);
    padding-top: 22px;
  }
  header {
    display: grid;
    gap: 6px;
    margin-bottom: 8px;
  }
  h2 {
    margin: 0;
    font-size: 17px;
    font-weight: 600;
  }
  header small,
  .copy small {
    color: var(--hf-muted);
    font-size: 13px;
    line-height: 1.5;
  }
  ul {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  li + li {
    border-top: 1px solid var(--hf-line);
  }
  a {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 16px;
    padding: 14px 0;
    color: inherit;
    text-decoration: none;
  }
  a:hover strong,
  a:focus-visible strong {
    color: var(--hf-accent);
  }
  .copy {
    display: grid;
    gap: 4px;
  }
</style>
