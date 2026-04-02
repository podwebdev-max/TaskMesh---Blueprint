import Link from "next/link";

export function PublicNav({ signedIn = false }: { signedIn?: boolean }) {
  return (
    <header className="sticky top-0 z-20 border-b border-white/10 bg-[rgba(4,8,22,0.72)] backdrop-blur-2xl">
      <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-4 px-4 py-4">
        <Link href="/" className="flex items-center gap-3">
          <div className="rounded-2xl border border-white/10 bg-[linear-gradient(135deg,rgba(139,92,246,0.24),rgba(34,211,238,0.14))] px-3 py-2 text-sm font-semibold text-white shadow-[0_10px_30px_rgba(76,29,149,0.28)]">
            TaskMesh
          </div>
          <div className="hidden text-sm text-zinc-400 sm:block">
            Premium personal AI command center
          </div>
        </Link>

        <nav className="hidden items-center gap-6 md:flex">
          <Link href="/" className="text-sm font-medium text-zinc-300 transition hover:text-white">
            Home
          </Link>
          <Link
            href="/docs"
            className="text-sm font-medium text-zinc-300 transition hover:text-white"
          >
            Docs
          </Link>
          <Link
            href="/download"
            className="text-sm font-medium text-zinc-300 transition hover:text-white"
          >
            Downloads
          </Link>
          <Link
            href="/docs/connector-roadmap"
            className="text-sm font-medium text-zinc-300 transition hover:text-white"
          >
            Roadmap
          </Link>
        </nav>

        <div className="flex items-center gap-3">
          <Link
            href="/dashboard"
            className="inline-flex items-center justify-center rounded-2xl border border-violet-400/30 bg-[linear-gradient(135deg,rgba(139,92,246,0.26),rgba(34,211,238,0.12))] px-4 py-2 text-sm font-medium text-white shadow-[0_14px_36px_rgba(76,29,149,0.26)] transition hover:translate-y-[-1px]"
          >
            {signedIn ? "Dashboard" : "Open dashboard"}
          </Link>
        </div>
      </div>
    </header>
  );
}
