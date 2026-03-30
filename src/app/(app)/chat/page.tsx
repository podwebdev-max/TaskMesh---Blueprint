export default function ChatPage() {
  return (
    <div className="space-y-4">
      <div>
        <div className="text-lg font-semibold tracking-tight">Chat</div>
        <p className="mt-1 text-sm text-zinc-600">
          Streaming chat + tool activity cards land in Phase 4.
        </p>
      </div>

      <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4">
        <div className="text-sm font-medium">Suggested prompts</div>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-zinc-700">
          <li>Summarize my Downloads folder</li>
          <li>Find the largest files in Documents</li>
          <li>Read the latest text file on my Desktop</li>
          <li>Show me my device status</li>
        </ul>
      </div>
    </div>
  );
}

