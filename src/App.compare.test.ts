// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("svelte", () =>
  vi.importActual<typeof import("svelte")>("svelte/internal"),
);
vi.mock("./searchWorker?worker", () => ({
  default: class {
    constructor() {
      throw new Error("Worker unavailable");
    }
  },
}));
vi.mock("./analytics", () => ({ track: vi.fn(), trackSearch: vi.fn() }));
vi.mock("./catalogData", () => ({
  loadCatalogData: vi.fn(async () => ({
    items: ["anthropic", "azure", "bedrock", "vertex_ai", "openai"].map(
      (provider, index) => ({
        name: `${provider}/model-${index}`,
        mode: "chat",
        litellm_provider: provider,
        input_cost_per_token: (index + 1) / 1e6,
        output_cost_per_token: (index + 1) / 1e5,
        max_input_tokens: (index + 1) * 100000,
        supports_vision: index % 2 === 0,
      }),
    ),
    lines: [],
    metadata: Promise.resolve(new Map()),
    fetchedAt: Date.now(),
  })),
}));

import App from "./App.svelte";
import { track } from "./analytics";

let app: App;
const boxes = () => [
  ...document.querySelectorAll<HTMLInputElement>(".compare-check input"),
];
const box = (name: string) =>
  document.querySelector<HTMLInputElement>(
    `tr[data-name="${name}"] .compare-check input`,
  )!;
const compareButton = () =>
  document.querySelector<HTMLButtonElement>(".compare-button");
const dialogRow = (label: string) =>
  [...document.querySelectorAll(".compare-dialog tbody tr")]
    .find((row) => row.querySelector("th")?.textContent === label)
    ?.querySelectorAll("td");
const mount = async (path: string) => {
  window.history.replaceState({}, "", path);
  app = new App({ target: document.body });
  await vi.waitFor(() => expect(boxes()).toHaveLength(5));
};

beforeEach(() => {
  document.body.innerHTML = "";
  vi.mocked(track).mockClear();
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response("{}")),
  );
  vi.stubGlobal("requestAnimationFrame", () => 0);
  vi.stubGlobal("cancelAnimationFrame", () => {});
  Object.defineProperty(HTMLDialogElement.prototype, "showModal", {
    configurable: true,
    value: function (this: HTMLDialogElement) {
      this.setAttribute("open", "");
    },
  });
  Object.defineProperty(HTMLDialogElement.prototype, "close", {
    configurable: true,
    value: function (this: HTMLDialogElement) {
      this.removeAttribute("open");
    },
  });
});
afterEach(() => {
  app?.$destroy();
  vi.unstubAllGlobals();
});

describe("Comparing models from the catalog", () => {
  it("needs two models before Compare works, then shows one column per model across providers", async () => {
    await mount("/");
    expect(compareButton()).toBeNull();

    box("anthropic/model-0").click();
    await vi.waitFor(() => expect(compareButton()?.disabled).toBe(true));
    expect(document.querySelector(".model-row.expanded")).toBeNull();

    box("azure/model-1").click();
    await vi.waitFor(() => expect(compareButton()?.disabled).toBe(false));
    compareButton()!.click();

    await vi.waitFor(() =>
      expect(
        document.querySelector(".compare-dialog")?.hasAttribute("open"),
      ).toBe(true),
    );
    const headers = [
      ...document.querySelectorAll(".compare-dialog thead th code"),
    ].map((cell) => cell.textContent);
    expect(headers).toEqual(["anthropic/model-0", "azure/model-1"]);
    expect([...dialogRow("Input")!].map((cell) => cell.textContent)).toEqual([
      "$1.00/M",
      "$2.00/M",
    ]);
    expect(
      [...dialogRow("Context window")!].map((cell) => cell.textContent),
    ).toEqual(["100,000 tokens", "200,000 tokens"]);
    expect([...dialogRow("Vision")!].map((cell) => cell.textContent)).toEqual([
      "Yes",
      "No",
    ]);
    expect(new URL(window.location.href).searchParams.get("compare")).toBe(
      "anthropic/model-0,azure/model-1",
    );
    expect(track).toHaveBeenCalledWith(
      "Compare Opened",
      expect.objectContaining({ count: 2, source: "catalog" }),
    );
  });

  it("stops at four models and frees a slot when one is removed", async () => {
    await mount("/");
    for (const input of boxes().slice(0, 4)) input.click();
    await vi.waitFor(() => expect(boxes()[4].disabled).toBe(true));
    expect(boxes().filter((input) => input.checked)).toHaveLength(4);

    document.querySelector<HTMLButtonElement>(".compare-chip button")!.click();
    await vi.waitFor(() => expect(boxes()[4].disabled).toBe(false));
    expect(boxes().filter((input) => input.checked)).toHaveLength(3);
  });

  it("opens a shared link and closes once fewer than two models are left", async () => {
    await mount("/?compare=bedrock/model-2,openai/model-4,not-a-model");
    await vi.waitFor(() =>
      expect(
        document.querySelectorAll(".compare-dialog thead th"),
      ).toHaveLength(2),
    );

    document.querySelector<HTMLButtonElement>(".compare-remove")!.click();
    await vi.waitFor(() =>
      expect(document.querySelector(".compare-dialog")).toBeNull(),
    );
    expect(new URL(window.location.href).searchParams.has("compare")).toBe(
      false,
    );
    expect(box("openai/model-4").checked).toBe(true);
  });
});
