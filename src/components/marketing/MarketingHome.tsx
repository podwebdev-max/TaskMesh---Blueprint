import Link from "next/link";
import { PublicNav } from "@/components/marketing/PublicNav";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { SurfaceCard } from "@/components/ui/SurfaceCard";

const PLATFORM_CARDS = [
  {
    title: "Connect your computer once",
    body: "Install the TaskMesh connector on macOS, Linux, or Windows and let it run quietly in the background."
  },
  {
    title: "Control everything from the web",
    body: "Chat with your agent, manage permissions, review approvals, and monitor device health from one clean web interface."
  },
  {
    title: "Keep trust visible",
    body: "TaskMesh keeps permissions, activity, diagnostics, and recovery guidance visible instead of hiding risky actions behind magic."
  }
];

const FEATURE_COLUMNS = [
  {
    title: "Web-first control center",
    items: [
      "Chat, devices, approvals, downloads, and diagnostics stay in one place.",
      "The same account manages every connected computer.",
      "Remote control works when the target computer is online and running the connector."
    ]
  },
  {
    title: "Safer agent actions",
    items: [
      "File reads, writes, appends, and replacements are permission-aware.",
      "Higher-trust actions can stop for explicit approval.",
      "Activity and device diagnostics make local actions understandable."
    ]
  },
  {
    title: "Built for normal users",
    items: [
      "Download-first install flow instead of copy-pasting secrets.",
      "Browser approval is the main pairing path.",
      "Troubleshooting and recovery are built into the product surface."
    ]
  }
];

export function MarketingHome({ signedIn = false }: { signedIn?: boolean }) {
  return (
    <div className="min-h-dvh text-zinc-50">
      <PublicNav signedIn={signedIn} />

      <main>
        <section className="relative overflow-hidden border-b border-white/10">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(139,92,246,0.24),transparent_28%),radial-gradient(circle_at_top_right,rgba(34,211,238,0.18),transparent_26%),radial-gradient(circle_at_center,rgba(255,255,255,0.06),transparent_42%)]" />
          <div className="mx-auto grid w-full max-w-7xl gap-10 px-4 py-20 lg:grid-cols-[1.25fr_0.75fr] lg:items-center">
            <div className="relative">
              <div className="flex flex-wrap items-center gap-3">
                <StatusBadge tone="accent">Public preview</StatusBadge>
                <StatusBadge tone="success">macOS, Linux, Windows</StatusBadge>
              </div>
              <h1 className="mt-8 max-w-5xl text-5xl font-semibold tracking-[-0.05em] text-white sm:text-6xl lg:text-7xl">
                Personal AI agents, designed like a luxury command center.
              </h1>
              <p className="mt-6 max-w-2xl text-lg leading-8 text-zinc-300">
                TaskMesh turns your computers into controllable agent endpoints from
                one premium web surface: install once, connect clearly, approve what
                matters, and watch every device, action, and permission from one
                elegant workspace.
              </p>
              <div className="mt-8 flex flex-wrap gap-4">
                <Link
                  href="/download"
                  className="inline-flex items-center justify-center rounded-2xl border border-violet-400/30 bg-[linear-gradient(135deg,rgba(139,92,246,0.28),rgba(34,211,238,0.12))] px-5 py-3 text-sm font-medium text-white shadow-[0_18px_40px_rgba(76,29,149,0.28)] transition hover:translate-y-[-1px]"
                >
                  Download TaskMesh
                </Link>
                <Link
                  href="/docs"
                  className="inline-flex items-center justify-center rounded-2xl border border-white/10 bg-white/5 px-5 py-3 text-sm font-medium text-zinc-100 transition hover:bg-white/10"
                >
                  Read the docs
                </Link>
                <Link
                  href="/dashboard"
                  className="inline-flex items-center justify-center rounded-2xl border border-white/10 bg-white/5 px-5 py-3 text-sm font-medium text-zinc-100 transition hover:bg-white/10"
                >
                  Open dashboard
                </Link>
              </div>
            </div>

            <div className="relative grid gap-4">
              <SurfaceCard title="What TaskMesh already handles">
                <div className="space-y-3 text-sm text-zinc-300">
                  <p>Connector install and browser pairing flows for macOS, Linux, and Windows.</p>
                  <p>Device health, approvals, activity, troubleshooting, and diagnostics in the web UI.</p>
                  <p>Anthropic-first chat runtime with local connector actions and permission-aware controls.</p>
                </div>
              </SurfaceCard>
              <SurfaceCard title="Why this matters">
                <div className="space-y-3 text-sm text-zinc-300">
                  <p>Most AI agent products either feel too technical or too opaque.</p>
                  <p>
                    TaskMesh is trying to make the powerful path feel approachable,
                    inspectable, and safe enough for real people.
                  </p>
                </div>
              </SurfaceCard>
            </div>
          </div>
        </section>

        <section className="mx-auto w-full max-w-7xl px-4 py-16">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            {PLATFORM_CARDS.map((card) => (
              <SurfaceCard key={card.title} title={card.title}>
                <p className="text-sm leading-6 text-zinc-300">{card.body}</p>
              </SurfaceCard>
            ))}
          </div>
        </section>

        <section className="border-y border-white/10 bg-white/3 backdrop-blur-xl">
          <div className="mx-auto w-full max-w-7xl px-4 py-16">
            <div className="max-w-3xl">
              <div className="text-xs font-medium uppercase tracking-[0.14em] text-violet-200/80">
                How It Works
              </div>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight text-white">
                Install locally. Manage globally.
              </h2>
              <p className="mt-4 text-sm leading-7 text-zinc-300">
                TaskMesh uses an outbound connector model. Your computer runs the connector
                in the background, connects back to the TaskMesh web app, and waits for
                approved local work. That means the browser stays in charge while local
                actions still happen on your own device.
              </p>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-4">
              {[
                "Download the installer",
                "Approve the computer in the browser",
                "Review permissions and connect Anthropic",
                "Chat with TaskMesh and approve local actions when needed"
              ].map((step, index) => (
                <div
                  key={step}
                  className="rounded-[26px] border border-white/10 bg-white/5 p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]"
                >
                  <div className="text-sm font-medium text-white">
                    {index + 1}. {step}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto w-full max-w-7xl px-4 py-16">
          <div className="max-w-3xl">
            <div className="text-xs font-medium uppercase tracking-[0.14em] text-violet-200/80">
              Platform Overview
            </div>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight text-white">
              The product surface is shared. The install layer adapts by platform.
            </h2>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-4 lg:grid-cols-3">
            {[
              {
                title: "macOS",
                body: "Most mature install path today, with package scaffolding, LaunchAgent direction, and a polished handoff back to the web UI."
              },
              {
                title: "Linux",
                body: "Now aligned to the same install, approve, and manage flow, with systemd-user service handling and Linux-specific repair guidance."
              },
              {
                title: "Windows",
                body: "Now included in the same preview install model, with package-route fallback, startup task setup, and Windows-specific recovery guidance."
              }
            ].map((platform) => (
              <SurfaceCard key={platform.title} title={platform.title}>
                <p className="text-sm leading-6 text-zinc-300">{platform.body}</p>
              </SurfaceCard>
            ))}
          </div>
        </section>

        <section className="border-t border-white/10 bg-white/3 backdrop-blur-xl">
          <div className="mx-auto w-full max-w-7xl px-4 py-16">
            <div className="max-w-3xl">
              <div className="text-xs font-medium uppercase tracking-[0.14em] text-violet-200/80">
                Why TaskMesh
              </div>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight text-white">
                Complex under the hood. Clear on the surface.
              </h2>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-4 lg:grid-cols-3">
              {FEATURE_COLUMNS.map((column) => (
                <SurfaceCard key={column.title} title={column.title}>
                  <div className="space-y-3">
                    {column.items.map((item) => (
                      <p key={item} className="text-sm leading-6 text-zinc-300">
                        {item}
                      </p>
                    ))}
                  </div>
                </SurfaceCard>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto w-full max-w-7xl px-4 py-16">
          <SurfaceCard
            title="Ready to try it?"
            description="Start with the public download and docs flow, then move into the dashboard when you want to connect devices and control them."
          >
            <div className="flex flex-wrap gap-4">
              <Link
                href="/download"
                className="inline-flex items-center justify-center rounded-2xl border border-violet-400/30 bg-[linear-gradient(135deg,rgba(139,92,246,0.28),rgba(34,211,238,0.12))] px-5 py-3 text-sm font-medium text-white shadow-[0_18px_40px_rgba(76,29,149,0.28)] transition hover:translate-y-[-1px]"
              >
                Go to downloads
              </Link>
              <Link
                href="/docs"
                className="inline-flex items-center justify-center rounded-2xl border border-white/10 bg-white/5 px-5 py-3 text-sm font-medium text-zinc-100 transition hover:bg-white/10"
              >
                Open docs
              </Link>
              <Link
                href="/sign-up"
                className="inline-flex items-center justify-center rounded-2xl border border-white/10 bg-white/5 px-5 py-3 text-sm font-medium text-zinc-100 transition hover:bg-white/10"
              >
                Create account
              </Link>
            </div>
          </SurfaceCard>
        </section>
      </main>
    </div>
  );
}
