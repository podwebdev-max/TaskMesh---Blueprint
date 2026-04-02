"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { SurfaceCard } from "@/components/ui/SurfaceCard";

type OSType = "macos" | "linux" | "windows" | "unknown";
type DownloadSnapshot = {
  hasAccount: boolean;
  hasConnectedDevice: boolean;
  connectedDeviceCount: number;
};

function detectOS(): OSType {
  if (typeof window === "undefined") return "unknown";
  const ua = navigator.userAgent.toLowerCase();
  const p = (navigator.platform || "").toLowerCase();

  if (ua.includes("mac") || p.includes("mac")) return "macos";
  if (ua.includes("win")) return "windows";
  if (ua.includes("linux")) return "linux";
  return "unknown";
}

function PlatformCard({
  title,
  description,
  primaryLabel,
  primaryHref,
  note
}: {
  title: string;
  description: string;
  primaryLabel: string;
  primaryHref: string;
  note: string;
}) {
  return (
    <SurfaceCard title={title} description={description} className="h-full">
      <div className="space-y-4">
        <StatusBadge tone="success">Available now</StatusBadge>
        <Link
          href={primaryHref}
          className="inline-flex w-full items-center justify-center rounded-2xl border border-violet-400/30 bg-[linear-gradient(135deg,rgba(139,92,246,0.28),rgba(34,211,238,0.12))] px-4 py-2.5 text-center text-sm font-medium text-white shadow-[0_14px_34px_rgba(76,29,149,0.24)] transition hover:translate-y-[-1px]"
        >
          {primaryLabel}
        </Link>
        <p className="text-sm text-zinc-300">{note}</p>
      </div>
    </SurfaceCard>
  );
}

export function DownloadsOverview({ snapshot }: { snapshot: DownloadSnapshot }) {
  const [os, setOs] = useState<OSType>("unknown");

  useEffect(() => {
    setOs(detectOS());
  }, []);

  const recommended = useMemo(() => {
    if (os === "macos") {
      return {
        title: "Recommended for this computer: macOS",
        description: "Use the Mac installer, then return here or to Setup to finish pairing.",
        primaryLabel: "Download for Mac",
        primaryHref: "/api/download/package?platform=macos"
      };
    }

    if (os === "linux") {
      return {
        title: "Recommended for this computer: Linux",
        description: "Use the Linux installer, then finish pairing from your account.",
        primaryLabel: "Download for Linux",
        primaryHref: "/api/download/package?platform=linux"
      };
    }

    if (os === "windows") {
      return {
        title: "Recommended for this computer: Windows",
        description: "Use the Windows installer, then finish pairing from your account.",
        primaryLabel: "Download for Windows",
        primaryHref: "/api/download/package?platform=windows"
      };
    }

    return {
      title: "Choose your computer",
      description: "Pick the installer for the computer you want to connect.",
      primaryLabel: "Open setup",
      primaryHref: "/setup"
    };
  }, [os]);

  const installState = snapshot.hasConnectedDevice
    ? {
        title: "A computer is already connected",
        description:
          snapshot.connectedDeviceCount > 1
            ? `You already have ${snapshot.connectedDeviceCount} connected computers. Download again only if you want to add another one.`
            : "You already have 1 connected computer. Download again only if you want to add another machine.",
        badgeTone: "success" as const,
        badgeLabel: "Already connected",
        primaryHref: "/devices",
        primaryLabel: "View devices",
        secondaryHref: "/setup",
        secondaryLabel: "Open setup"
      }
    : {
        title: "Connect your first computer",
        description:
          "Download the installer for your platform, run it, then come back here to finish pairing.",
        badgeTone: "accent" as const,
        badgeLabel: "Setup in progress",
        primaryHref: recommended.primaryHref,
        primaryLabel: recommended.primaryLabel,
        secondaryHref: "/setup",
        secondaryLabel: "Open setup"
      };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Downloads"
        title="Downloads"
        description="Pick the installer for the computer you want to add, run it, then come back to Setup to connect that device."
        actions={<StatusBadge tone="accent">Account-linked install</StatusBadge>}
      />

      <SurfaceCard
        title={installState.title}
        description={installState.description}
      >
        <div className="flex flex-wrap items-center gap-3">
          <StatusBadge tone={installState.badgeTone}>{installState.badgeLabel}</StatusBadge>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Link
            href={installState.primaryHref}
            className="inline-flex w-full items-center justify-center rounded-2xl border border-violet-400/30 bg-[linear-gradient(135deg,rgba(139,92,246,0.28),rgba(34,211,238,0.12))] px-4 py-2.5 text-center text-sm font-medium text-white shadow-[0_14px_34px_rgba(76,29,149,0.24)] transition hover:translate-y-[-1px] sm:w-auto"
          >
            {installState.primaryLabel}
          </Link>
          <Link
            href={installState.secondaryHref}
            className="inline-flex w-full items-center justify-center rounded-2xl border border-white/10 bg-white/5 px-4 py-2.5 text-center text-sm font-medium text-zinc-100 transition hover:bg-white/10 sm:w-auto"
          >
            {installState.secondaryLabel}
          </Link>
          <Link
            href="/docs/connector-troubleshooting"
            className="inline-flex w-full items-center justify-center rounded-2xl border border-white/10 bg-white/5 px-4 py-2.5 text-center text-sm font-medium text-zinc-100 transition hover:bg-white/10 sm:w-auto"
          >
            Troubleshooting
          </Link>
        </div>
      </SurfaceCard>

      <SurfaceCard title={recommended.title} description={recommended.description}>
        <p className="text-sm text-zinc-300">
          The flow should stay simple inside the app too: download the installer,
          run it on that computer, then return to Setup to confirm the connection.
        </p>
      </SurfaceCard>

      <SurfaceCard
        title="The shortest path"
        description="This is the clearest way to add a computer without getting lost."
      >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {[
            "1. Download the installer for the computer you want to add.",
            "2. Run it and let TaskMesh place the connector in the background.",
            "3. Come back to Setup or Devices to confirm the computer is connected."
          ].map((step) => (
            <div
              key={step}
              className="rounded-[24px] border border-white/10 bg-white/5 p-4 text-sm text-zinc-200"
            >
              {step}
            </div>
          ))}
        </div>
      </SurfaceCard>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <PlatformCard
          title="macOS"
          description="Best fit for this machine if you are installing on Mac."
          primaryLabel="Download for Mac"
          primaryHref="/api/download/package?platform=macos"
          note="Falls back to the preview installer helper when a packaged Mac installer is not present."
        />
        <PlatformCard
          title="Linux"
          description="Linux follows the same install-then-pair flow."
          primaryLabel="Download for Linux"
          primaryHref="/api/download/package?platform=linux"
          note="Supports the same pairing flow, with code pairing available for SSH and headless environments."
        />
        <PlatformCard
          title="Windows"
          description="Windows follows the same install-then-pair flow."
          primaryLabel="Download for Windows"
          primaryHref="/api/download/package?platform=windows"
          note="Uses the same dashboard-managed pairing model after install."
        />
      </div>

      <SurfaceCard
        title="If the computer does not appear right away"
        description="Do the smallest next step that gets the machine connected."
      >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="rounded-[24px] border border-white/10 bg-white/5 p-4">
            <div className="text-sm font-medium text-white">Open Setup</div>
            <p className="mt-2 text-sm text-zinc-300">
              Setup is where you reconnect the installed computer to your account.
            </p>
          </div>
          <div className="rounded-[24px] border border-white/10 bg-white/5 p-4">
            <div className="text-sm font-medium text-white">Check Devices</div>
            <p className="mt-2 text-sm text-zinc-300">
              Devices will tell you if the connector is online, stale, or still missing.
            </p>
          </div>
          <div className="rounded-[24px] border border-white/10 bg-white/5 p-4">
            <div className="text-sm font-medium text-white">Use Help</div>
            <p className="mt-2 text-sm text-zinc-300">
              Only drop into troubleshooting when the normal install-and-connect path did not work.
            </p>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-3">
          <Link
            href="/setup"
            className="inline-flex items-center justify-center rounded-2xl border border-violet-400/30 bg-[linear-gradient(135deg,rgba(139,92,246,0.28),rgba(34,211,238,0.12))] px-4 py-2.5 text-sm font-medium text-white shadow-[0_14px_34px_rgba(76,29,149,0.24)] transition hover:translate-y-[-1px]"
          >
            Open setup
          </Link>
          <Link
            href="/devices"
            className="inline-flex items-center justify-center rounded-2xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-medium text-zinc-100 transition hover:bg-white/10"
          >
            Check devices
          </Link>
          <Link
            href="/docs/connector-troubleshooting"
            className="inline-flex items-center justify-center rounded-2xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-medium text-zinc-100 transition hover:bg-white/10"
          >
            Public troubleshooting
          </Link>
        </div>
      </SurfaceCard>
    </div>
  );
}

