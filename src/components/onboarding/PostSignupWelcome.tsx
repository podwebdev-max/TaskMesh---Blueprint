"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { SurfaceCard } from "@/components/ui/SurfaceCard";

type WelcomeSnapshot = {
  name: string;
  completedSteps: number;
  totalSteps: number;
};

export function PostSignupWelcome({ snapshot }: { snapshot: WelcomeSnapshot }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const id = window.setTimeout(() => setVisible(true), 80);
    return () => window.clearTimeout(id);
  }, []);

  return (
    <div
      className={`space-y-6 transition-all duration-700 ${
        visible ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"
      }`}
    >
      <section className="overflow-hidden rounded-[28px] border border-zinc-200 bg-[radial-gradient(circle_at_top_left,_rgba(139,92,246,0.14),_transparent_34%),radial-gradient(circle_at_top_right,_rgba(16,185,129,0.10),_transparent_28%),white] p-8">
        <div className="flex flex-wrap items-center gap-3">
          <StatusBadge tone="success">Account created</StatusBadge>
          <StatusBadge tone="accent">
            {snapshot.completedSteps} / {snapshot.totalSteps} steps ready
          </StatusBadge>
        </div>

        <h1 className="mt-6 max-w-3xl text-4xl font-semibold tracking-tight text-zinc-950 sm:text-5xl">
          Welcome{snapshot.name ? `, ${snapshot.name}` : ""}. Let&apos;s get your
          first TaskMesh setup moving.
        </h1>

        <p className="mt-4 max-w-2xl text-base leading-7 text-zinc-600">
          Your account is ready. The next smooth step is connecting a computer,
          then choosing what TaskMesh can access before you start using the full
          dashboard.
        </p>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Link
            href="/setup"
            className="inline-flex items-center justify-center rounded-2xl bg-zinc-900 px-6 py-3 text-sm font-medium text-white hover:bg-zinc-800"
          >
            Start guided setup
          </Link>
          <Link
            href="/download"
            className="inline-flex items-center justify-center rounded-2xl border border-zinc-200 bg-white px-6 py-3 text-sm font-medium text-zinc-800 hover:bg-zinc-50"
          >
            Download TaskMesh
          </Link>
          <Link
            href="/dashboard"
            className="inline-flex items-center justify-center rounded-2xl border border-zinc-200 bg-white px-6 py-3 text-sm font-medium text-zinc-800 hover:bg-zinc-50"
          >
            Skip to dashboard
          </Link>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <SurfaceCard title="1. Connect a computer">
          <p className="text-sm leading-6 text-zinc-600">
            Install the connector on macOS, Linux, or Windows, then pair it to
            your account so TaskMesh can see its status and work through it.
          </p>
        </SurfaceCard>

        <SurfaceCard title="2. Connect Anthropic">
          <p className="text-sm leading-6 text-zinc-600">
            Add your Anthropic key and default model so the assistant can run
            with your account-backed settings.
          </p>
        </SurfaceCard>

        <SurfaceCard title="3. Review permissions">
          <p className="text-sm leading-6 text-zinc-600">
            Decide what TaskMesh can read or do locally, and which actions
            should always stop for approval first.
          </p>
        </SurfaceCard>
      </div>

      <SurfaceCard
        title="This is your calmer first screen"
        description="The full dashboard is still there, but new accounts get a softer first-run experience before landing in the larger control surface."
      >
        <p className="text-sm leading-6 text-zinc-600">
          Once your first computer is connected, the dashboard becomes much more
          useful because it can show real device health, approvals, activity,
          and setup progress instead of a big mostly-empty screen.
        </p>
      </SurfaceCard>
    </div>
  );
}
