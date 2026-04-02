 "use client";

import type { ReactNode } from "react";
import { useState } from "react";
import { ShellSidebar } from "@/components/nav/ShellSidebar";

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

export function AppShell({
  children,
  session,
  onboarding
}: {
  children: ReactNode;
  session: SessionLike;
  onboarding: OnboardingSnapshot;
}) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  return (
    <div className="min-h-dvh text-zinc-50">
      <div
        className={`mx-auto grid w-full max-w-[1600px] grid-cols-1 gap-6 px-4 py-6 transition-[grid-template-columns] duration-300 xl:px-8 ${
          sidebarCollapsed
            ? "lg:grid-cols-[88px_minmax(0,1fr)]"
            : "lg:grid-cols-[280px_minmax(0,1fr)]"
        }`}
      >
        <ShellSidebar
          session={session}
          onboarding={onboarding}
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed((current) => !current)}
        />
        <main className="relative rounded-[36px] border border-white/10 bg-[linear-gradient(180deg,rgba(255,255,255,0.08),rgba(255,255,255,0.04))] p-6 shadow-[0_30px_120px_rgba(2,6,23,0.55),inset_0_1px_0_rgba(255,255,255,0.08)] backdrop-blur-2xl xl:p-8">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(139,92,246,0.14),transparent_28%),radial-gradient(circle_at_top_right,rgba(34,211,238,0.10),transparent_24%)]" />
          <div className="relative">{children}</div>
        </main>
      </div>
    </div>
  );
}

