<script lang="ts">
  import {
    SHOWDOWNS,
    showdownModelLab,
    showdownPath,
    showdownRows,
  } from "./showdowns";
  import { getProviderLogo } from "./providers";
  import { track } from "./analytics";

  const dateLabel = (date: string) =>
    new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      timeZone: "UTC",
    });

  const open = (slug: string, target: string) =>
    track("Showdown Opened", { showdown: slug, source: "benchmarks", target });
</script>

{#if SHOWDOWNS.length}
  <section class="showdowns" id="showdowns" aria-labelledby="showdowns-title">
    <header>
      <h2 id="showdowns-title">Model showdowns</h2>
      <p>
        Experiments LiteLLM runs on new models. Single runs, each with a video.
        Open one for the full results.
      </p>
    </header>
    {#each SHOWDOWNS as s (s.slug)}
      <article class="showdown">
        <a
          class="title"
          href={showdownPath(s.slug)}
          on:click={() => open(s.slug, "title")}
          ><strong>{s.title}</strong><time datetime={s.date}
            >{dateLabel(s.date)}</time
          ><span aria-hidden="true">→</span></a
        >
        <p class="blurb">{s.blurb}</p>
        <div class="table-wrap">
          <table>
            <caption class="visually-hidden"
              >{s.title} results, models in alphabetical order</caption
            >
            <thead>
              <tr>
                <th scope="col">Model</th>
                {#each s.columns as column}<th scope="col">{column}</th>{/each}
              </tr>
            </thead>
            <tbody>
              {#each showdownRows(s) as row (row.model)}
                <tr>
                  <th scope="row"
                    ><span class="model">{#if getProviderLogo(showdownModelLab(row.model))}<img
                        src={getProviderLogo(showdownModelLab(row.model))}
                        alt=""
                      />{/if}{row.model}</span
                    ></th
                  >
                  {#each row.cells as cell}<td>{cell}</td>{/each}
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
        <a
          class="more"
          href={showdownPath(s.slug)}
          on:click={() => open(s.slug, "more")}
          >Video and details <span aria-hidden="true">→</span></a
        >
      </article>
    {/each}
  </section>
{/if}

<style>
  .showdowns {
    margin-top: 12px;
    padding-top: 22px;
    border-top: 1px solid var(--hf-line);
  }
  header h2 {
    font-size: 17px;
    font-weight: 600;
  }
  header p,
  .blurb {
    margin-top: 6px;
    color: var(--hf-muted);
    font-size: 13px;
    line-height: 1.5;
  }
  .showdown {
    margin-top: 20px;
    padding: 16px 18px;
    border: 1px solid var(--hf-line);
    border-radius: 10px;
  }
  .title {
    display: flex;
    align-items: baseline;
    gap: 10px;
    color: inherit;
    text-decoration: none;
  }
  .title strong {
    font-size: 16px;
    font-weight: 600;
  }
  .title time {
    color: var(--hf-muted);
    font-size: 12px;
  }
  .title span {
    margin-left: auto;
  }
  .title:hover strong,
  .title:focus-visible strong,
  .more:hover,
  .more:focus-visible {
    color: var(--hf-accent);
  }
  .table-wrap {
    margin-top: 12px;
    overflow-x: auto;
  }
  table {
    width: 100%;
    border-collapse: collapse;
    font-size: 13px;
  }
  th,
  td {
    padding: 8px 10px;
    border-top: 1px solid var(--hf-line);
    text-align: right;
    white-space: nowrap;
  }
  thead th {
    border-top: 0;
    color: var(--hf-muted);
    font-weight: 500;
  }
  th:first-child {
    text-align: left;
  }
  tbody th {
    font-weight: 500;
  }
  .model {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  img {
    width: 16px;
    height: 16px;
    object-fit: contain;
  }
  td {
    font-variant-numeric: tabular-nums;
  }
  .more {
    display: inline-block;
    margin-top: 10px;
    color: var(--hf-muted);
    font-size: 13px;
    text-decoration: none;
  }
  .visually-hidden {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip: rect(0 0 0 0);
    white-space: nowrap;
  }
</style>
