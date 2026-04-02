export type ProviderStatus = "recommended" | "available" | "coming_soon";

export type ProviderDefinition = {
  id: "anthropic" | "openai" | "gemini";
  name: string;
  shortDescription: string;
  setupHint: string;
  status: ProviderStatus;
  models: string[];
};

export const PROVIDERS: ProviderDefinition[] = [
  {
    id: "anthropic",
    name: "Anthropic",
    shortDescription:
      "Excellent for careful reasoning, longer-form help, and a calm default assistant experience.",
    setupHint: "Recommended first provider for TaskMesh development.",
    status: "recommended",
    models: ["claude-sonnet-4-20250514"]
  },
  {
    id: "openai",
    name: "OpenAI",
    shortDescription:
      "Broad model support with strong ecosystem familiarity and a simple BYOK setup path.",
    setupHint: "Second provider to add after Anthropic.",
    status: "available",
    models: ["gpt-4.1", "gpt-4o", "gpt-4.1-mini"]
  },
  {
    id: "gemini",
    name: "Gemini",
    shortDescription:
      "Useful breadth and pricing flexibility, especially as a future alternate provider option.",
    setupHint: "Available after the primary provider flow is established.",
    status: "available",
    models: ["gemini-2.0-flash", "gemini-1.5-pro"]
  }
];

