import Link from "next/link";
import type { ReactNode } from "react";

const NAV_ITEMS: Array<{ href: string; label: string }> = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/chat", label: "Chat" },
  { href: "/devices", label: "Devices" },
  { href: "/integrations", label: "Integrations" },
  { href: "/permissions", label: "Permissions" },
  { href: "/activity", label: "Activity" },
  { href: "/settings", label: "Settings" }
];

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh bg-zinc-50 text-zinc-950">
      <div className="mx-auto grid w-full max-w-6xl grid-cols-1 gap-6 px-4 py-6 md:grid-cols-[240px_1fr]">
        <aside className="rounded-2xl border border-zinc-200 bg-white p-4">
          <div className="flex items-baseline justify-between">
            <div className="text-sm font-semibold tracking-tight">TaskMesh</div>
            <Link
              href="/onboarding"
              className="text-xs text-zinc-600 underline-offset-4 hover:underline"
            >
              Setup
            </Link>
          </div>
          <nav className="mt-4 flex flex-col gap-1">
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-lg px-3 py-2 text-sm text-zinc-700 hover:bg-zinc-100 hover:text-zinc-950"
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </aside>
        <main className="rounded-2xl border border-zinc-200 bg-white p-6">
          {children}
        </main>
      </div>
    </div>
  );
}

