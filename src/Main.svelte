<script lang="ts">
  import { onMount } from "svelte";
  import App from "./App.svelte";
  import Benchmarks from "./Benchmarks.svelte";
  import Changelog from "./Changelog.svelte";
  import Providers from "./Providers.svelte";
  import Cookbook from "./Cookbook.svelte";
  import Guardrails from "./Guardrails.svelte";
  import type AskAI from "./AskAI.svelte";
  import { tick } from "svelte";
  import RequestForm from "./RequestForm.svelte";
  import {
    initAnalytics,
    track,
    trackPageView,
    trackTabChange,
  } from "./analytics";
  import { PAGE_TITLES } from "./pageTitles";
  import { COMPARE_PARAM } from "./modelCompare";
  import { sanitizeSearchQuery } from "./searchQuery";

  type Tab =
    | "benchmarks"
    | "changelog"
    | "models"
    | "providers"
    | "cookbook"
    | "guardrails";
  type Theme = "light" | "dark";
  const navigation: { id: Tab; label: string }[] = [
    { id: "models", label: "Models" },
    { id: "providers", label: "Providers" },
    { id: "benchmarks", label: "Benchmarks" },
    { id: "changelog", label: "Changelog" },
  ];
  let activeTab: Tab = getTabFromLocation();
  let searchQuery = sanitizeSearchQuery(
    new URLSearchParams(window.location.search).get("q"),
  );
  let modelSearchQuery = searchQuery;
  let catalog: App | null = null;
  let pageRevision = 0;
  let pageKey = `${activeTab}:${window.location.search}:0`;
  let theme: Theme = "light";
  let moreMenuOpen = false;
  let searchInput: HTMLInputElement;
  let requestForm: RequestForm;
  let askAI: AskAI;
  let AIComponent: typeof AskAI | undefined;
  async function openAI() {
    AIComponent ||= (await import("./AskAI.svelte")).default;
    await tick();
    void askAI.openPanel();
  }
  let aiOpen = false;
  let header: HTMLElement;
  let headerHeight = 85;
  onMount(() => {
    const resize = () => {
      headerHeight = Math.max(0, header.getBoundingClientRect().bottom);
    };
    const observer = new ResizeObserver(resize);
    observer.observe(header);
    window.addEventListener("scroll", resize, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", resize);
    };
  });

  const tabPaths: Record<Tab, string> = {
    changelog: "/changelog",
    benchmarks: "/benchmarks",
    models: "/",
    providers: "/providers",
    cookbook: "/cookbook",
    guardrails: "/guardrails",
  };

  function getTabFromLocation(): Tab {
    const path = window.location.pathname.replace(/\/$/, "") || "/";
    if (path === "/changelog") return "changelog";
    if (path === "/benchmarks" || path.startsWith("/benchmarks/")) return "benchmarks";
    if (path === "/search") return "models";
    if (path === "/providers") return "providers";
    if (path === "/cookbook") return "cookbook";
    if (path === "/guardrails") return "guardrails";
    if (
      path === "/discover" &&
      !new URLSearchParams(window.location.search).has("q")
    )
      return "benchmarks";
    return "models";
  }

  function updatePage(tab: Tab, preserveSelection = false) {
    if (!(preserveSelection && activeTab === "models" && tab === "models" && catalog?.restoreComparison())) {
      pageRevision += 1;
      pageKey = `${tab}:${window.location.search}:${pageRevision}`;
    }
    activeTab = tab;
    searchQuery = sanitizeSearchQuery(
      new URLSearchParams(window.location.search).get("q"),
    );
    modelSearchQuery = searchQuery;
    document.title = PAGE_TITLES[tab];
    moreMenuOpen = false;
  }

  function selectTab(tab: Tab, query = "", preserveSelection = false) {
    const params = new URLSearchParams();
    const cleanQuery = sanitizeSearchQuery(query);
    if (tab === "models" && cleanQuery) params.set("q", cleanQuery);
    const sharedComparison = new URLSearchParams(window.location.search).get(COMPARE_PARAM);
    if (preserveSelection && sharedComparison) params.set(COMPARE_PARAM, sharedComparison);
    const suffix = params.size ? `?${params}` : "";
    const destination = `${tabPaths[tab]}${suffix}`;
    if (
      `${window.location.pathname}${window.location.search}` !== destination
    ) {
      window.history.pushState({ tab }, "", destination);
    }
    updatePage(tab, preserveSelection);
    if (tab === "models" || tab === "providers") trackTabChange(tab);
    trackPageView(tab);
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function navigate(event: MouseEvent, tab: Tab) {
    if (
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      event.button !== 0
    )
      return;
    event.preventDefault();
    selectTab(tab);
  }

  function setTheme(nextTheme: Theme, source = "toggle") {
    if (source === "toggle") track("Theme Changed", { theme: nextTheme });
    theme = nextTheme;
    document.documentElement.dataset.theme = theme;
    try {
      window.localStorage.setItem("litellm-handoff-theme", theme);
    } catch {
      // The theme toggle also works when browser storage is unavailable.
    }
  }

  function handleKeyboard(event: KeyboardEvent) {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
      event.preventDefault();
      searchInput?.focus();
    }
    if (event.key === "Escape") moreMenuOpen = false;
  }

  function openRequest() {
    track("Request Model Clicked", { source: "nav" });
    moreMenuOpen = false;
    requestForm?.openModal(activeTab === "models" ? modelSearchQuery : "");
  }

  function handleQueryChange(event: CustomEvent<{ query: string }>) {
    modelSearchQuery = sanitizeSearchQuery(event.detail.query);
    searchQuery = modelSearchQuery;
  }

  function handleModelRequest(event: Event) {
    const modelName = (event as CustomEvent<{ modelName?: string }>).detail
      ?.modelName;
    requestForm?.openModal(sanitizeSearchQuery(modelName));
  }

  onMount(() => {
    try {
      const savedTheme = window.localStorage.getItem("litellm-handoff-theme");
      setTheme(savedTheme === "dark" ? "dark" : "light", "saved");
    } catch {
      setTheme("light", "saved");
    }
    initAnalytics();
    document.title = PAGE_TITLES[activeTab];
    trackPageView(activeTab);
    const onPopState = () => {
      updatePage(getTabFromLocation(), true);
      trackPageView(activeTab);
    };
    window.addEventListener("popstate", onPopState);
    window.addEventListener("request-support", handleModelRequest);
    if (new URLSearchParams(window.location.search).get("request") === "true")
      requestForm?.openModal();
    return () => {
      window.removeEventListener("popstate", onPopState);
      window.removeEventListener("request-support", handleModelRequest);
    };
  });
</script>

<svelte:window on:keydown={handleKeyboard} />

<div class="app-container handoff-app">
  <header class="hf-header" bind:this={header}>
    <div class="hf-header-inner">
      <a
        class="hf-brand"
        href="/"
        on:click={(event) => navigate(event, "models")}
        aria-label="LiteLLM Models home"
      >
        <img
          src={theme === "light"
            ? "/brand/litellm-primary-blue.svg"
            : "/brand/litellm-primary-white.svg"}
          alt="LiteLLM"
          width="132"
          height="32"
        />
        <span>/ MODELS</span>
      </a>

      <nav class="hf-nav" aria-label="Main navigation">
        {#each navigation as item}
          <a
            href={tabPaths[item.id]}
            aria-current={activeTab === item.id ? "page" : undefined}
            on:click={(event) => navigate(event, item.id)}>{item.label}</a
          >
        {/each}
      </nav>

      <div class="hf-header-tools">
        <form
          class="hf-header-search"
          action="/search"
          role="search"
          on:submit|preventDefault={() => selectTab("models", searchQuery, activeTab === "models")}
        >
          <svg
            width="15"
            height="15"
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            stroke-width="1.5"
            aria-hidden="true"
            ><circle cx="8.5" cy="8.5" r="5.5" /><path d="m13 13 4 4" /></svg
          >
          <input
            bind:this={searchInput}
            bind:value={searchQuery}
            name="q"
            type="search"
            placeholder="Search models"
            aria-label="Search models"
            autocomplete="off"
          />
          <kbd aria-hidden="true">⌘ K</kbd>
        </form>

        <div class="hf-header-actions">
          <a
            class="hf-docs"
            href="https://docs.litellm.ai"
            target="_blank"
            rel="noopener noreferrer">Docs ↗</a
          >
          <button
            class="hf-ask-ai"
            type="button"
            aria-expanded={aiOpen}
            aria-controls="models-ai-chat"
            on:click={openAI}><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 4h10a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H8l-4 3v-3a2 2 0 0 1-2-2V7a3 3 0 0 1 3-3Z"/><path d="M6 8h7M6 11h4"/></svg>Ask AI</button
          >
          <button
            class="hf-theme-toggle"
            type="button"
            on:click={() => setTheme(theme === "light" ? "dark" : "light")}
            aria-label={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
            title={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
          >
            {#if theme === "light"}
              <svg
                width="19"
                height="19"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="1.5"
                aria-hidden="true"
                ><path
                  d="M20.8 13.1A9 9 0 0 1 10.9 3.2 9 9 0 1 0 20.8 13.1Z"
                /></svg
              >
            {:else}
              <svg
                width="19"
                height="19"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="1.5"
                aria-hidden="true"
                ><circle cx="12" cy="12" r="4" /><path
                  d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"
                /></svg
              >
            {/if}
          </button>
          <div class="hf-more">
            <button
              class="hf-more-toggle"
              type="button"
              aria-label="More navigation"
              aria-expanded={moreMenuOpen}
              aria-controls="hf-more-menu"
              on:click={() => (moreMenuOpen = !moreMenuOpen)}
              ><svg
                width="20"
                height="20"
                viewBox="0 0 20 20"
                fill="currentColor"
                aria-hidden="true"
                ><circle cx="4" cy="10" r="1.5" /><circle
                  cx="10"
                  cy="10"
                  r="1.5"
                /><circle cx="16" cy="10" r="1.5" /></svg
              ></button
            >
            {#if moreMenuOpen}
              <nav
                class="hf-more-menu"
                id="hf-more-menu"
                aria-label="More navigation"
              >
                <a
                  href="/cookbook"
                  aria-current={activeTab === "cookbook" ? "page" : undefined}
                  on:click={(event) => navigate(event, "cookbook")}>Cookbook</a
                >
                <a
                  href="/guardrails"
                  aria-current={activeTab === "guardrails" ? "page" : undefined}
                  on:click={(event) => navigate(event, "guardrails")}
                  >Guardrails</a
                >
                <a href="/models">All models index</a>
                <a href="/compare/custom">Compare models</a>
                <a href="/calculator">Pricing calculator</a>
                <a href="/new-models">New models</a>
                <a href="/deprecated-models">Recently deprecated</a>
                <a
                  href="https://github.com/BerriAI/litellm"
                  target="_blank"
                  rel="noopener noreferrer">GitHub ↗</a
                >
                <button type="button" on:click={openRequest}
                  >Request a model +</button
                >
              </nav>
            {/if}
          </div>
        </div>
      </div>
    </div>
  </header>

  {#key pageKey}
    <div class="hf-route" class:hf-catalog-route={activeTab === "models"}>
      {#if activeTab === "changelog"}
        <Changelog />
      {:else if activeTab === "benchmarks"}
        <Benchmarks />
      {:else if activeTab === "models"}
        <App compact {aiOpen} bind:this={catalog} on:querychange={handleQueryChange} on:askai={openAI} />
      {:else if activeTab === "providers"}
        <Providers />
      {:else if activeTab === "cookbook"}
        <Cookbook />
      {:else if activeTab === "guardrails"}
        <Guardrails />
      {/if}
    </div>
  {/key}
  <div style={`--ai-header-height: ${headerHeight}px`}>
    <svelte:component
      this={AIComponent}
      bind:this={askAI}
      on:change={(event) => {
        aiOpen = event.detail;
      }}
    />
  </div>
  <RequestForm bind:this={requestForm} />
</div>
