const DOCS = "https://docs.litellm.ai/docs";
const ENDPOINT_GUIDE = "supported_endpoints";

// These literals are valid in both JSON and Python.
type ExampleValue =
  | string
  | number
  | ExampleValue[]
  | { [key: string]: ExampleValue };
type RequestExample = {
  sdk: string;
  fields: Record<string, ExampleValue>;
  proxyFields?: Record<string, ExampleValue>;
  upload?: { field: string; file: string };
};

export type ModelUsage = { guide: string } & (
  | { endpoint: string; example: RequestExample }
  | { endpoint?: string; example?: undefined }
);

const decisionInput = [
  {
    type: "message",
    role: "user",
    content: [
      { type: "input_text", text: "Please refund the duplicate charge." },
    ],
  },
];
const decisionQuestions = [
  {
    type: "predicate",
    name: "refund_request",
    instructions: "Is the customer asking for a refund?",
  },
];

const MODES: Record<string, ModelUsage> = {
  chat: {
    endpoint: "/v1/chat/completions",
    guide: "completion/input",
    example: {
      sdk: "completion",
      fields: { messages: [{ role: "user", content: "Hello!" }] },
    },
  },
  completion: {
    endpoint: "/v1/completions",
    guide: "text_completion",
    example: { sdk: "text_completion", fields: { prompt: "Once upon a time" } },
  },
  responses: {
    endpoint: "/v1/responses",
    guide: "response_api",
    example: { sdk: "responses", fields: { input: "Hello!" } },
  },
  embedding: {
    endpoint: "/v1/embeddings",
    guide: "embedding/supported_embedding",
    example: {
      sdk: "embedding",
      fields: { input: ["hello world"] },
      proxyFields: { input: "hello world" },
    },
  },
  image_generation: {
    endpoint: "/v1/images/generations",
    guide: "image_generation",
    example: {
      sdk: "image_generation",
      fields: { prompt: "A cute baby sea otter" },
      proxyFields: { n: 1, size: "1024x1024" },
    },
  },
  image_edit: {
    endpoint: "/v1/images/edits",
    guide: "image_edits",
    example: {
      sdk: "image_edit",
      fields: { prompt: "Describe your edit" },
      upload: { field: "image", file: "image.png" },
    },
  },
  audio_transcription: {
    endpoint: "/v1/audio/transcriptions",
    guide: "audio_transcription",
    example: {
      sdk: "transcription",
      fields: {},
      upload: { field: "file", file: "audio.mp3" },
    },
  },
  audio_speech: {
    endpoint: "/v1/audio/speech",
    guide: "text_to_speech",
    example: {
      sdk: "speech",
      fields: { input: "Hello from LiteLLM", voice: "alloy" },
    },
  },
  video_generation: {
    endpoint: "/v1/videos",
    guide: "videos",
    example: {
      sdk: "video_generation",
      fields: { prompt: "A sunset over the ocean" },
    },
  },
  decisions: {
    endpoint: "/v1/decisions",
    guide: "decisions",
    example: {
      sdk: "decisions",
      fields: { input: decisionInput, questions: decisionQuestions },
    },
  },
  rerank: {
    endpoint: "/v1/rerank",
    guide: "rerank",
    example: {
      sdk: "rerank",
      fields: {
        query: "What is the capital of France?",
        documents: ["Paris is in France.", "Rome is in Italy."],
      },
    },
  },
  moderation: {
    endpoint: "/v1/moderations",
    guide: "moderation",
    example: { sdk: "moderation", fields: { input: "Hello from LiteLLM" } },
  },
  ocr: {
    endpoint: "/v1/ocr",
    guide: "ocr",
    example: {
      sdk: "ocr",
      fields: {
        document: {
          type: "document_url",
          document_url: "https://arxiv.org/pdf/2201.04234",
        },
      },
    },
  },
  search: { endpoint: "/v1/search", guide: "search" },
  evaluation: { guide: "decisions" },
  extraction: { endpoint: "/v1/extraction", guide: "extraction" },
  guardrail: {
    endpoint: "/guardrails/apply_guardrail",
    guide: "apply_guardrail",
  },
  vector_store: { guide: "vector_stores" },
};

const ROUTES = new Map(
  [
    ...Object.values(MODES),
    ...[
      { endpoint: "/v1/systemone", guide: "decisions#v1systemone" },
      { endpoint: "/v1/evals", guide: "evals_api" },
      { endpoint: "/v1/messages", guide: "anthropic_unified" },
      {
        endpoint: "/v1/listen",
        guide: "pass_through/deepgram_listen_websocket",
      },
      { endpoint: "/v1/vector_stores", guide: "vector_stores" },
      { endpoint: "/v1beta/interactions", guide: "interactions" },
    ],
  ].flatMap((usage): [string, ModelUsage][] =>
    usage.endpoint ? [[usage.endpoint, usage]] : [],
  ),
);

export function getModelUsage({
  mode,
  supported_endpoints,
}: {
  mode?: string;
  supported_endpoints?: unknown;
}): ModelUsage {
  const normalizedMode = mode?.toLowerCase() ?? "";
  const modeUsage = Object.hasOwn(MODES, normalizedMode)
    ? MODES[normalizedMode]
    : undefined;
  const routes = Array.isArray(supported_endpoints)
    ? supported_endpoints.filter(
        (endpoint): endpoint is string =>
          typeof endpoint === "string" && endpoint.startsWith("/"),
      )
    : [];
  const available = routes.map(
    (endpoint) => ROUTES.get(endpoint) ?? ROUTES.get("/v1" + endpoint),
  );
  const selected =
    modeUsage && (!routes.length || available.includes(modeUsage))
      ? modeUsage
      : available.find((usage) => usage !== undefined) ?? {
          guide: modeUsage?.guide ?? ENDPOINT_GUIDE,
        };
  return { ...selected, guide: `${DOCS}/${selected.guide}` };
}

export function getLiteLLmSdkSnippet(
  example: RequestExample,
  model: string,
): string {
  const { sdk, fields, upload } = example;
  const args = Object.entries({ model, ...fields }).map(
    ([key, value]) => `${key}=${JSON.stringify(value)}`,
  );
  if (upload)
    args.push(`${upload.field}=open(${JSON.stringify(upload.file)}, "rb")`);
  return `from litellm import ${sdk}\n\nresponse = ${sdk}(\n    ${args.join(",\n    ")},\n)`;
}

function shellQuote(value: string): string {
  return `'${value.replaceAll("'", "'\"'\"'")}'`;
}

export function getLiteLLmProxyCurlSnippet(
  endpoint: string,
  example: RequestExample,
  model: string,
): string {
  const fields = { model, ...example.fields, ...example.proxyFields };
  const args = ['-H "Authorization: Bearer $LITELLM_API_KEY"'];
  if (example.upload) {
    args.push(
      ...Object.entries(fields).map(
        ([key, value]) => `--form-string ${shellQuote(`${key}=${value}`)}`,
      ),
      `-F ${shellQuote(`${example.upload.field}=@${example.upload.file}`)}`,
    );
  } else {
    args.push(
      '-H "Content-Type: application/json"',
      `-d ${shellQuote(JSON.stringify(fields, null, 2))}`,
    );
  }
  return [`curl http://0.0.0.0:4000${endpoint}`, ...args].join(" \\\n  ");
}

export function highlightSnippet(
  snippet: string,
  language: "python" | "curl",
): string {
  const parts =
    language === "python"
      ? /"(?:\\.|[^"\\])*"|\b(?:from|import)\b/g
      : /'(?:[^']*)'|"(?:\\.|[^"\\])*"/g;
  const escape = (text: string) =>
    text
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
  let position = 0;
  let html = "";
  for (const match of snippet.matchAll(parts)) {
    const index = match.index!;
    const token = match[0];
    const style =
      token.startsWith('"') || token.startsWith("'") ? "code-str" : "code-kw";
    html +=
      escape(snippet.slice(position, index)) +
      `<span class="${style}">${escape(token)}</span>`;
    position = index + token.length;
  }
  return html + escape(snippet.slice(position));
}
