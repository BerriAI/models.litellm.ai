// @vitest-environment happy-dom

import { execFileSync } from "node:child_process";
import { describe, expect, it } from "vitest";
import {
  getLiteLLmProxyCurlSnippet,
  getLiteLLmSdkSnippet,
  getModelUsage,
  highlightSnippet,
} from "./modelUsage";

const model = 'provider/model\'s "name" <tag>&';
const modes = [
  ["chat", "completion", "/v1/chat/completions", "messages"],
  ["completion", "text_completion", "/v1/completions", "prompt"],
  ["responses", "responses", "/v1/responses", "input"],
  ["image_generation", "image_generation", "/v1/images/generations", "prompt"],
  ["image_edit", "image_edit", "/v1/images/edits", "image"],
  ["embedding", "embedding", "/v1/embeddings", "input"],
  ["audio_transcription", "transcription", "/v1/audio/transcriptions", "file"],
  ["audio_speech", "speech", "/v1/audio/speech", "input"],
  ["video_generation", "video_generation", "/v1/videos", "prompt"],
  ["rerank", "rerank", "/v1/rerank", "documents"],
  ["decisions", "decisions", "/v1/decisions", "questions"],
  ["moderation", "moderation", "/v1/moderations", "input"],
  ["ocr", "ocr", "/v1/ocr", "document"],
];

function highlightedText(html: string): string | null {
  const template = document.createElement("template");
  template.innerHTML = html;
  return template.content.textContent;
}

describe("model request examples", () => {
  it.each(modes)(
    "uses the SDK and proxy request for %s",
    (mode, sdk, endpoint, field) => {
      const usage = getModelUsage({ mode });
      expect(usage.endpoint).toBe(endpoint);
      expect(usage.example).toBeDefined();
      const python = getLiteLLmSdkSnippet(usage.example!, model);
      expect(python).toContain("from litellm import " + sdk + "\n");
      expect(python).toContain("model=" + JSON.stringify(model));
      expect(python).toContain(field + "=");
      expect(highlightedText(highlightSnippet(python, "python"))).toBe(python);

      const curl = getLiteLLmProxyCurlSnippet(endpoint, usage.example!, model);
      expect(highlightedText(highlightSnippet(curl, "curl"))).toBe(curl);
      const output = execFileSync(
        "bash",
        ["-c", 'curl() { printf "%s\\n" "$@"; }\n' + curl],
        {
          encoding: "utf8",
          env: { ...process.env, LITELLM_API_KEY: "test-key-abc" },
        },
      );
      const lines = output.trimEnd().split("\n");

      expect(lines[0]).toBe("http://0.0.0.0:4000" + endpoint);
      expect(lines).toContain("Authorization: Bearer test-key-abc");
      if (mode === "image_edit" || mode === "audio_transcription") {
        expect(lines).toContain("model=" + model);
        expect(lines).toContain(
          mode === "image_edit" ? "image=@image.png" : "file=@audio.mp3",
        );
      } else {
        const data = JSON.parse(
          lines.slice(lines.indexOf("-d") + 1).join("\n"),
        );
        expect(data.model).toBe(model);
        expect(data).toHaveProperty(field);
      }
    },
  );

  it("prefers the mode's endpoint when advertised and uses metadata when the mode's endpoint is absent", () => {
    expect(
      getModelUsage({
        mode: "responses",
        supported_endpoints: ["/v1/chat/completions", "/v1/responses"],
      }).example?.sdk,
    ).toBe("responses");
    expect(
      getModelUsage({
        mode: "chat",
        supported_endpoints: ["/v1/batch", "/v1/responses"],
      }).example?.sdk,
    ).toBe("responses");
    expect(
      getModelUsage({
        supported_endpoints: ["/v1/decisions"],
      }).example?.sdk,
    ).toBe("decisions");
  });

  it.each([
    {
      mode: "decisions",
      endpoint: "/v1/systemone",
      guide: "decisions#v1systemone",
    },
    { mode: "evaluation", endpoint: "/v1/evals", guide: "evals_api" },
    { mode: "chat", endpoint: "/v1/messages", guide: "anthropic_unified" },
    {
      mode: "audio_transcription",
      endpoint: "/v1/listen",
      guide: "pass_through/deepgram_listen_websocket",
    },
    { mode: "evaluation", guide: "decisions" },
    { mode: "search", guide: "search" },
    { mode: "vector_store", guide: "vector_stores" },
    { mode: "guardrail", guide: "apply_guardrail" },
    { mode: "extraction", guide: "extraction" },
    { mode: "unknown", guide: "supported_endpoints" },
    { mode: "chat", endpoint: "/v1/unknown", guide: "completion/input" },
    { mode: undefined, guide: "supported_endpoints" },
  ])(
    "links to $guide when no example matches $mode and $endpoint",
    ({ mode, endpoint, guide }) => {
      const usage = getModelUsage({
        mode,
        supported_endpoints: endpoint ? [endpoint] : [],
      });
      expect(usage.example).toBeUndefined();
      expect(usage.guide).toBe("https://docs.litellm.ai/docs/" + guide);
    },
  );
});
