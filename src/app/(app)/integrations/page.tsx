export default function IntegrationsPage() {
  return (
    <div className="space-y-4">
      <div>
        <div className="text-lg font-semibold tracking-tight">Integrations</div>
        <p className="mt-1 text-sm text-zinc-600">
          Provider setup (OpenAI / Anthropic / Gemini) lands in Phase 2.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        {["OpenAI", "Anthropic", "Gemini"].map((name) => (
          <div
            key={name}
            className="rounded-xl border border-zinc-200 bg-zinc-50 p-4"
          >
            <div className="text-sm font-medium">{name}</div>
            <div className="mt-1 text-sm text-zinc-600">
              Add key, test, pick model.
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

