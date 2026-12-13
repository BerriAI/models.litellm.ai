<script lang="ts">
  import { SHOWDOWNS, showdownPath } from "./showdowns";
  import { track } from "./analytics";
</script>

{#if SHOWDOWNS.length}
  <section class="showdowns" aria-labelledby="showdowns-title">
    <h2 id="showdowns-title">Model showdowns</h2>
    <p>
      One-off experiments LiteLLM runs on new models. Each links to its video
      and results.
    </p>
    <ul>
      {#each SHOWDOWNS as showdown (showdown.slug)}
        <li>
          <a
            href={showdownPath(showdown.slug)}
            on:click={() =>
              track("Showdown Opened", { showdown: showdown.slug })}
          >
            <img src={showdown.poster} alt="" loading="lazy" />
            <span>
              <strong>{showdown.title}</strong>
              <small>{showdown.date} · {showdown.rows.length} models</small>
              <em>{showdown.summary}</em>
            </span>
          </a>
        </li>
      {/each}
    </ul>
  </section>
{/if}

<style>
  .showdowns {
    border-top: 1px solid var(--hf-line);
    margin-top: 12px;
    padding: 22px 0;
  }
  h2 {
    font-size: 17px;
    font-weight: 600;
  }
  p,
  small,
  em {
    color: var(--hf-muted);
    font-size: 13px;
    line-height: 1.5;
    font-style: normal;
  }
  p {
    margin: 8px 0 14px;
  }
  ul {
    list-style: none;
    padding: 0;
    display: grid;
    gap: 12px;
  }
  a {
    display: flex;
    gap: 16px;
    align-items: center;
    padding: 12px;
    border: 1px solid var(--hf-line);
    border-radius: 8px;
    color: inherit;
    text-decoration: none;
  }
  a:hover,
  a:focus-visible {
    border-color: var(--hf-accent);
  }
  img {
    width: 160px;
    aspect-ratio: 16 / 9;
    object-fit: cover;
    border-radius: 6px;
    flex: none;
  }
  span {
    display: grid;
    gap: 4px;
    min-width: 0;
  }
  @media (max-width: 600px) {
    a {
      flex-direction: column;
      align-items: stretch;
    }
    img {
      width: 100%;
    }
  }
</style>
