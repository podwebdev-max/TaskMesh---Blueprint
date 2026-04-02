export const ANTHROPIC_MODEL_OPTIONS = [
  "claude-sonnet-4-20250514"
] as const;

const ANTHROPIC_MODEL_ALIASES: Record<string, string> = {
  "claude-3-7-sonnet-latest": "claude-sonnet-4-20250514",
  "claude-3-7-sonnet-20250219": "claude-sonnet-4-20250514",
  "claude-3-5-sonnet-latest": "claude-sonnet-4-20250514"
};

export function normalizeAnthropicModel(model?: string | null) {
  const trimmed = model?.trim();
  if (!trimmed) {
    return ANTHROPIC_MODEL_OPTIONS[0];
  }

  return ANTHROPIC_MODEL_ALIASES[trimmed] ?? trimmed;
}
