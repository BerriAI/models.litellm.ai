<script lang="ts">
  import { SHOWDOWNS } from "./showdowns";
  import { track } from "./analytics";
</script>

{#if SHOWDOWNS.length}
  <a
    class="showdowns"
    href="/showdowns"
    on:click={() => track("Showdowns Opened", { source: "benchmarks" })}
  >
    <span
      ><strong>Model showdowns</strong><small
        >Experiments we run on new models, each with a video and results</small
      ></span
    ><span aria-hidden="true">→</span>
  </a>
{/if}

<style>
  .showdowns {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 16px;
    margin-top: 12px;
    padding: 18px 0;
    border-top: 1px solid var(--hf-line);
    color: inherit;
    text-decoration: none;
  }
  .showdowns:hover strong,
  .showdowns:focus-visible strong {
    color: var(--hf-accent);
  }
  span:first-child {
    display: grid;
    gap: 4px;
  }
  small {
    color: var(--hf-muted);
    font-size: 13px;
  }
</style>
