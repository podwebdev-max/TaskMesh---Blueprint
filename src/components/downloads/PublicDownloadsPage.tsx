"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { SurfaceCard } from "@/components/ui/SurfaceCard";

type OSType = "macos" | "linux" | "windows" | "unknown";

function detectOS(): OSType {
  if (typeof window === "undefined") return "unknown";
  const ua = navigator.userAgent.toLowerCase();
  const p = (navigator.platform || "").toLowerCase();

  if (ua.includes("mac") || p.includes("mac")) return "macos";
  if (ua.includes("win")) return "windows";
  if (ua.includes("linux")) return "linux";
  return "unknown";
}

function getPlatformCopy(os: OSType) {
  if (os === "macos") {
    return {
      name: "macOS",
      primaryLabel: "Download for Mac",
      primaryHref: "/api/download/package?platform=macos",
      helper:
        "Best fit for this Mac. Download it, run it, then come back to connect the computer in your dashboard."
    };
  }

  if (os === "linux") {
    return {
      name: "Linux",
      primaryLabel: "Download for Linux",
      primaryHref: "/api/download/package?platform=linux",
      helper:
        "Install on Linux, let the connector start in the background, then connect it from TaskMesh."
    };
  }

  if (os === "windows") {
    return {
      name: "Windows",
      primaryLabel: "Download for Windows",
      primaryHref: "/api/download/package?platform=windows",
      helper:
        "Install on Windows first, then connect that computer to your dashboard."
    };
  }

  return {
    name: "your computer",
    primaryLabel: "View all downloads",
    primaryHref: "#platforms",
    helper:
      "Choose your platform, install TaskMesh, then connect that computer from your dashboard."
  };
}

function PlatformDownloadCard({
  title,
  description,
  downloadHref,
  nextHref,
  nextLabel,
  notes
}: {
  title: string;
  description: string;
  downloadHref: string;
  nextHref: string;
  nextLabel: string;
  notes: string[];
}) {
  return (
    <SurfaceCard title={title} description={description} className="h-full">
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <StatusBadge tone="success">Available now</StatusBadge>
        </div>
        <div className="flex flex-col gap-3">
          <Link
            href={downloadHref}
              className="inline-flex items-center justify-center rounded-2xl border border-violet-400/30 bg-[linear-gradient(135deg,rgba(139,92,246,0.28),rgba(34,211,238,0.12))] px-5 py-3 text-sm font-medium text-white shadow-[0_14px_34px_rgba(76,29,149,0.24)] transition hover:translate-y-[-1px]"
          >
            Download
          </Link>
          <Link
            href={nextHref}
              className="inline-flex items-center justify-center rounded-2xl border border-white/10 bg-white/5 px-5 py-3 text-sm font-medium text-zinc-100 transition hover:bg-white/10"
          >
            {nextLabel}
          </Link>
        </div>
        <div className="space-y-2 text-sm leading-6 text-zinc-300">
          {notes.map((note) => (
            <p key={note}>{note}</p>
          ))}
        </div>
      </div>
    </SurfaceCard>
  );
}

export function PublicDownloadsPage() {
  const [os, setOs] = useState<OSType>("unknown");

  useEffect(() => {
    setOs(detectOS());
  }, []);

  const recommended = useMemo(() => getPlatformCopy(os), [os]);

  return (
    <>
      <main>
        <section className="relative overflow-hidden border-b border-white/10">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(139,92,246,0.22),transparent_28%),radial-gradient(circle_at_top_right,rgba(34,211,238,0.16),transparent_26%)]" />
          <div className="mx-auto grid w-full max-w-7xl gap-10 px-4 py-20 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
            <div className="relative">
              <div className="flex flex-wrap items-center gap-3">
                <StatusBadge tone="accent">Public download</StatusBadge>
                <StatusBadge tone="success">No sign-in required</StatusBadge>
              </div>
              <h1 className="mt-6 max-w-4xl text-5xl font-semibold tracking-[-0.05em] text-white sm:text-6xl">
                Install TaskMesh in one step. Connect it in one more.
              </h1>
              <p className="mt-6 max-w-2xl text-lg leading-8 text-zinc-300">
                The whole flow should be simple: download the installer for your
                computer, run it, then open your dashboard and connect that device.
                No account is required just to download.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link
                  href={recommended.primaryHref}
                  className="inline-flex items-center justify-center rounded-2xl border border-violet-400/30 bg-[linear-gradient(135deg,rgba(139,92,246,0.28),rgba(34,211,238,0.12))] px-6 py-3 text-sm font-medium text-white shadow-[0_18px_40px_rgba(76,29,149,0.28)] transition hover:translate-y-[-1px]"
                >
                  {recommended.primaryLabel}
                </Link>
                <Link
                  href="/dashboard"
                  className="inline-flex items-center justify-center rounded-2xl border border-white/10 bg-white/5 px-6 py-3 text-sm font-medium text-zinc-100 transition hover:bg-white/10"
                >
                  Open dashboard
                </Link>
              </div>
              <p className="mt-4 text-sm text-zinc-400">{recommended.helper}</p>
            </div>

            <SurfaceCard title="The simple path">
              <div className="space-y-4">
                {[
                  "1. Download the installer for your computer.",
                  "2. Run it and let TaskMesh install the connector in the background.",
                  "3. Open your dashboard and connect that computer to your account.",
                  "4. Use chat, permissions, approvals, activity, and device health from the web."
                ].map((step) => (
                  <div
                    key={step}
                    className="rounded-[24px] border border-white/10 bg-white/5 px-4 py-3 text-sm text-zinc-200"
                  >
                    {step}
                  </div>
                ))}
              </div>
            </SurfaceCard>
          </div>
        </section>

        <section className="mx-auto w-full max-w-7xl px-4 py-16">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <SurfaceCard title="Download now">
              <p className="text-sm leading-6 text-zinc-300">
                You can get the installer immediately. Users should not hit an auth
                wall before they can even start.
              </p>
            </SurfaceCard>
            <SurfaceCard title="Install once">
              <p className="text-sm leading-6 text-zinc-300">
                The connector should install quietly and stay running in the
                background so the computer can reconnect later on its own.
              </p>
            </SurfaceCard>
            <SurfaceCard title="Connect clearly">
              <p className="text-sm leading-6 text-zinc-300">
                The dashboard should make it obvious when the computer is linked,
                which device you are controlling, and how to recover if something
                fails.
              </p>
            </SurfaceCard>
          </div>
        </section>

        <section id="platforms" className="border-y border-white/10 bg-white/3 backdrop-blur-xl">
          <div className="mx-auto w-full max-w-7xl px-4 py-16">
            <div className="max-w-3xl">
              <div className="text-xs font-medium uppercase tracking-[0.14em] text-violet-200/80">
                Platform Downloads
              </div>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight text-white">
                Pick your computer and start the install.
              </h2>
              <p className="mt-4 text-sm leading-7 text-zinc-300">
                All three platforms follow the same product story: install locally,
                then manage the connection from the web.
              </p>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-4 lg:grid-cols-3">
              <PlatformDownloadCard
                title="macOS"
                description="Download on Mac, run it, then open your dashboard to finish connecting."
                downloadHref="/api/download/package?platform=macos"
                nextHref="/dashboard"
                nextLabel="Open dashboard"
                notes={[
                  "Best fit if you are installing on a Mac.",
                  "Installs the connector so it can keep running in the background.",
                  "After install, come back to TaskMesh and connect the Mac to your account."
                ]}
              />
              <PlatformDownloadCard
                title="Linux"
                description="Download on Linux, install it, then connect the machine from your dashboard."
                downloadHref="/api/download/package?platform=linux"
                nextHref="/dashboard"
                nextLabel="Open dashboard"
                notes={[
                  "Keeps the same install-then-connect flow as the other platforms.",
                  "Runs as a background user service after install.",
                  "Recovery steps are available if you are using SSH or a locked-down setup."
                ]}
              />
              <PlatformDownloadCard
                title="Windows"
                description="Download on Windows, run it, then connect the computer from the dashboard."
                downloadHref="/api/download/package?platform=windows"
                nextHref="/dashboard"
                nextLabel="Open dashboard"
                notes={[
                  "Follows the same simple story: install first, connect second.",
                  "Sets up the connector to keep starting in the background.",
                  "Use the dashboard and help docs if the computer does not appear right away."
                ]}
              />
            </div>
          </div>
        </section>

        <section className="mx-auto w-full max-w-7xl px-4 py-16">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <SurfaceCard title="Need help installing?" description="Start here if something did not connect the first time.">
              <div className="flex flex-col gap-3 sm:flex-row">
                <Link
                  href="/dashboard"
                  className="inline-flex items-center justify-center rounded-2xl border border-violet-400/30 bg-[linear-gradient(135deg,rgba(139,92,246,0.28),rgba(34,211,238,0.12))] px-5 py-3 text-sm font-medium text-white shadow-[0_14px_34px_rgba(76,29,149,0.24)] transition hover:translate-y-[-1px]"
                >
                  Open dashboard
                </Link>
                <Link
                  href="/docs/connector-troubleshooting"
                  className="inline-flex items-center justify-center rounded-2xl border border-white/10 bg-white/5 px-5 py-3 text-sm font-medium text-zinc-100 transition hover:bg-white/10"
                >
                  Troubleshooting
                </Link>
              </div>
            </SurfaceCard>

            <SurfaceCard title="Already installed?" description="If TaskMesh is already on the computer, the next step is just connecting it to your account.">
              <div className="flex flex-col gap-3 sm:flex-row">
                <Link
                  href="/dashboard"
                  className="inline-flex items-center justify-center rounded-2xl border border-violet-400/30 bg-[linear-gradient(135deg,rgba(139,92,246,0.28),rgba(34,211,238,0.12))] px-5 py-3 text-sm font-medium text-white shadow-[0_14px_34px_rgba(76,29,149,0.24)] transition hover:translate-y-[-1px]"
                >
                  Open dashboard
                </Link>
                <Link
                  href="/docs"
                  className="inline-flex items-center justify-center rounded-2xl border border-white/10 bg-white/5 px-5 py-3 text-sm font-medium text-zinc-100 transition hover:bg-white/10"
                >
                  Read docs
                </Link>
                <Link
                  href="/docs/installer-trust"
                  className="inline-flex items-center justify-center rounded-2xl border border-white/10 bg-white/5 px-5 py-3 text-sm font-medium text-zinc-100 transition hover:bg-white/10"
                >
                  Installer trust
                </Link>
              </div>
            </SurfaceCard>
          </div>
        </section>
      </main>
    </>
  );
}
