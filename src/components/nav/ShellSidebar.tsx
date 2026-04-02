"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { SignOutButton } from "@/components/auth/SignOutButton";

const NAV_ITEMS: Array<{
  href: string;
  label: string;
  description: string;
}> = [
  {
    href: "/dashboard",
    label: "Home",
    description: "Overview and important status"
  },
  {
    href: "/chat",
    label: "Chat",
    description: "Primary assistant surface"
  },
  {
    href: "/devices",
    label: "Devices",
    description: "Linked computers and status"
  },
  {
    href: "/downloads",
    label: "Downloads",
    description: "Install TaskMesh on a computer"
  },
  {
    href: "/help",
    label: "Help",
    description: "Recovery, reconnecting, and fixes"
  },
  {
    href: "/integrations",
    label: "Integrations",
    description: "Anthropic and future providers"
  },
  {
    href: "/permissions",
    label: "Permissions",
    description: "Trust and approval rules"
  },
  {
    href: "/activity",
    label: "Activity",
    description: "Audit trail and events"
  },
  {
    href: "/settings",
    label: "Settings",
    description: "Preferences and diagnostics"
  }
];

type SessionLike = {
  user: {
    id: string;
    name: string;
    email: string;
  };
} | null;

type OnboardingSnapshot = {
  completedSteps: number;
  totalSteps: number;
  hasAnthropic: boolean;
  connectedDeviceCount: number;
};

export function ShellSidebar({
  session,
  onboarding: _onboarding,
  collapsed = false,
  onToggleCollapse
}: {
  session: SessionLike;
  onboarding: OnboardingSnapshot;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
}) {
  const pathname = usePathname();

  return (
    <aside className="rounded-[36px] border border-white/10 bg-[linear-gradient(180deg,rgba(255,255,255,0.10),rgba(255,255,255,0.04))] p-4 shadow-[0_24px_100px_rgba(2,6,23,0.52),inset_0_1px_0_rgba(255,255,255,0.08)] backdrop-blur-2xl lg:sticky lg:top-6 lg:h-[calc(100dvh-3rem)]">
      <div className="flex h-full min-h-0 flex-col">
        <div
          className={`rounded-[28px] border border-white/10 bg-[linear-gradient(180deg,rgba(255,255,255,0.10),rgba(255,255,255,0.03))] ${
            collapsed ? "p-3" : "p-5"
          }`}
        >
          {collapsed ? (
            <div className="flex justify-center">
              <button
                type="button"
                onClick={onToggleCollapse}
                className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-white/10 bg-white/5 text-lg font-medium text-zinc-100 transition-all duration-200 hover:scale-[1.03] hover:bg-white/10"
                aria-label="Expand sidebar"
                title="Expand sidebar"
              >
                {"..."}
              </button>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-base font-semibold tracking-[-0.02em] text-white">
                  TaskMesh
                </div>
                <div className="mt-2 text-xs uppercase tracking-[0.2em] text-zinc-400">
                  Personal AI command deck
                </div>
              </div>
              <button
                type="button"
                onClick={onToggleCollapse}
                className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-white/10 bg-white/5 text-lg font-medium text-zinc-100 transition-all duration-200 hover:scale-[1.03] hover:bg-white/10"
                aria-label="Collapse sidebar"
              >
                {"X"}
              </button>
            </div>
          )}
        </div>

        {!collapsed ? (
          <div className="mt-5 min-h-0 flex-1 overflow-y-auto pr-1">
            <div className="px-2 text-[11px] font-medium uppercase tracking-[0.2em] text-zinc-500">
              Workspace
            </div>
            <nav className="mt-3 flex flex-col gap-1.5 pb-4">
              {NAV_ITEMS.map((item) => {
                const active =
                  pathname === item.href ||
                  (item.href !== "/dashboard" && pathname.startsWith(item.href));

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`rounded-2xl border px-3 py-3 transition ${
                      active
                        ? "border-violet-400/25 bg-[linear-gradient(135deg,rgba(139,92,246,0.22),rgba(34,211,238,0.10))] text-white shadow-[0_10px_30px_rgba(76,29,149,0.28)]"
                        : "border-transparent bg-white/5 text-zinc-300 hover:border-white/10 hover:bg-white/8"
                    }`}
                  >
                    <div className="text-sm font-medium">{item.label}</div>
                    <div
                      className={`mt-1 text-xs ${
                        active ? "text-zinc-200" : "text-zinc-500"
                      }`}
                    >
                      {item.description}
                    </div>
                  </Link>
                );
              })}
            </nav>
          </div>
        ) : null}

        {session && !collapsed ? (
          <div className="mt-4 border-t border-white/10 pt-4">
            <div className="rounded-[28px] border border-white/10 bg-white/5 p-5">
              <div className="text-sm font-medium text-white">{session.user.name}</div>
              <div className="mt-1 text-xs text-zinc-400">{session.user.email}</div>
              <div className="mt-4">
                <SignOutButton />
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </aside>
  );
}

