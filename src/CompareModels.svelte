<script lang="ts">
  import { createEventDispatcher, onMount } from "svelte";
  import { compareGroups, type CompareModel } from "./modelCompare";

  export let models: CompareModel[] = [];
  export let modelPages: Record<string, string> = {};

  const dispatch = createEventDispatcher<{
    close: void;
    remove: { name: string };
  }>();
  let dialog: HTMLDialogElement;
  let copied = false;

  $: groups = compareGroups(models);
  $: differs = (values: string[]) => new Set(values).size > 1;

  onMount(() => {
    if (!dialog.open) dialog.showModal();
    return () => {
      if (dialog?.open) dialog.close();
    };
  });

  function copyLink() {
    navigator.clipboard?.writeText(window.location.href).then(() => {
      copied = true;
      setTimeout(() => (copied = false), 1500);
    });
  }
</script>

<!-- svelte-ignore a11y-click-events-have-key-events a11y-no-noninteractive-element-interactions -->
<dialog
  bind:this={dialog}
  class="compare-dialog"
  aria-labelledby="compare-title"
  on:cancel|preventDefault={() => dispatch("close")}
  on:click={(event) => {
    if (event.target === dialog) dispatch("close");
  }}
>
  <div class="compare-header">
    <h2 id="compare-title">Compare {models.length} models</h2>
    <div class="compare-header-actions">
      <button class="compare-link" type="button" on:click={copyLink}
        >{copied ? "Link copied" : "Copy link"}</button
      >
      <button
        class="compare-close"
        type="button"
        aria-label="Close comparison"
        on:click={() => dispatch("close")}>×</button
      >
    </div>
  </div>
  <div class="compare-scroll">
    <table class="compare-table">
      <thead>
        <tr>
          <td></td>
          {#each models as model (model.name)}
            <th scope="col">
              {#if modelPages[model.name]}
                <a href={`/models/${modelPages[model.name]}`}
                  >{model.display_name ?? model.name}</a
                >
              {:else}
                <span>{model.display_name ?? model.name}</span>
              {/if}
              <code title={model.name}>{model.name}</code>
              <button
                class="compare-remove"
                type="button"
                on:click={() => dispatch("remove", { name: model.name })}
                >Remove</button
              >
            </th>
          {/each}
        </tr>
      </thead>
      {#each groups as group (group.title)}
        <tbody>
          <tr class="compare-group">
            <th scope="rowgroup" colspan={models.length + 1}>
              {group.title}{#if group.note}<span> {group.note}</span>{/if}
            </th>
          </tr>
          {#each group.rows as row (row.label)}
            <tr class:differs={differs(row.values)}>
              <th scope="row">{row.label}</th>
              {#each row.values as value}
                <td class:yes={value === "Yes"} class:no={value === "No"}
                  >{value}</td
                >
              {/each}
            </tr>
          {/each}
        </tbody>
      {/each}
    </table>
  </div>
  <p class="compare-note">
    Rows where the models differ are highlighted. Data is from LiteLLM's price
    file.
  </p>
</dialog>

<style>
  dialog {
    width: min(1040px, calc(100vw - 32px));
    max-height: calc(100vh - 48px);
    margin: auto;
    padding: 0;
    border: 1px solid var(--border-color-strong);
    border-radius: 8px;
    background: var(--bg-color);
    color: var(--text-color);
    box-shadow: 0 24px 80px #0003;
  }
  dialog[open] {
    display: flex;
    flex-direction: column;
  }
  dialog::backdrop {
    background: #050a1860;
    backdrop-filter: blur(3px);
  }
  .compare-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 18px 20px 12px;
  }
  .compare-header-actions {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  h2 {
    font-size: 19px;
    font-weight: 600;
    letter-spacing: -0.03em;
  }
  .compare-link,
  .compare-remove {
    border: 0;
    background: none;
    color: var(--litellm-primary);
    font-size: 0.8125rem;
    font-weight: 500;
    cursor: pointer;
    padding: 0;
  }
  .compare-link:hover,
  .compare-remove:hover {
    text-decoration: underline;
  }
  .compare-remove {
    color: var(--muted-color);
    font-size: 0.75rem;
  }
  .compare-close {
    border: 0;
    background: transparent;
    color: var(--muted-color);
    font-size: 24px;
    line-height: 1;
    width: 30px;
    height: 30px;
    border-radius: 4px;
    cursor: pointer;
  }
  .compare-close:hover {
    background: var(--bg-secondary);
  }
  .compare-scroll {
    overflow: auto;
    border-top: 1px solid var(--border-color);
    border-bottom: 1px solid var(--border-color);
  }
  .compare-table {
    width: 100%;
    border-collapse: collapse;
    font-size: 0.875rem;
  }
  .compare-table th,
  .compare-table td {
    padding: 0.5rem 0.875rem;
    text-align: left;
    vertical-align: top;
    border-bottom: 1px solid var(--border-color);
  }
  thead th,
  thead td {
    position: sticky;
    top: 0;
    z-index: 2;
    background: var(--bg-secondary);
  }
  thead th {
    min-width: 170px;
    font-weight: 600;
  }
  thead th a,
  thead th span {
    display: block;
    color: var(--text-color);
    overflow-wrap: anywhere;
  }
  thead th a {
    color: var(--litellm-primary);
    text-decoration: none;
  }
  thead th a:hover {
    text-decoration: underline;
  }
  thead th code {
    display: block;
    margin: 2px 0 4px;
    font-size: 0.75rem;
    font-weight: 400;
    color: var(--muted-color);
    overflow-wrap: anywhere;
  }
  tbody th[scope="row"],
  thead td {
    position: sticky;
    left: 0;
    z-index: 1;
    background: var(--bg-color);
    font-weight: 500;
    color: var(--text-secondary);
    white-space: nowrap;
  }
  thead td {
    z-index: 3;
    background: var(--bg-secondary);
  }
  .compare-group th {
    background: var(--bg-tertiary);
    font-size: 0.75rem;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    color: var(--text-secondary);
  }
  .compare-group th span {
    font-weight: 400;
    text-transform: none;
    letter-spacing: 0;
    color: var(--muted-color);
  }
  tr.differs td {
    background: var(--hover-bg);
    font-weight: 600;
  }
  td.yes {
    color: var(--success-color);
  }
  td.no {
    color: var(--muted-color);
  }
  .compare-note {
    padding: 10px 20px 14px;
    font-size: 0.75rem;
    color: var(--muted-color);
  }
  @media (max-width: 640px) {
    thead th {
      min-width: 130px;
    }
    .compare-table th,
    .compare-table td {
      padding: 0.4rem 0.6rem;
    }
    tbody th[scope="row"] {
      white-space: normal;
      max-width: 110px;
    }
  }
</style>
