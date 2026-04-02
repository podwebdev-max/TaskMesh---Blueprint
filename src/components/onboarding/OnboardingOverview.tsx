import Link from "next/link";
import { PublicNav } from "@/components/marketing/PublicNav";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { PairDeviceCard } from "./PairDeviceCard";

type OnboardingSnapshot = {
  hasAccount: boolean;
  hasConnectedDevice: boolean;
  connectedDeviceCount: number;
  hasAnthropic: boolean;
  hasPermissions: boolean;
  completedSteps: number;
  totalSteps: number;
};

function StepCard({
  step,
  title,
  description,
  status
}: {
  step: string;
  title: string;
  description: string;
  status: "current" | "next" | "later";
}) {
  const tone = status === "current" ? "accent" : status === "next" ? "success" : "neutral";
  const label = status === "current" ? "Active now" : status === "next" ? "Next up" : "Later";

  return (
    <div className="rounded-[24px] border border-white/10 bg-white/5 p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-xs font-medium uppercase tracking-[0.14em] text-zinc-500">
            {step}
          </div>
          <div className="mt-1 text-sm font-medium text-white">{title}</div>
        </div>
        <StatusBadge tone={tone}>{label}</StatusBadge>
      </div>
      <p className="mt-2 text-sm leading-6 text-zinc-300">{description}</p>
    </div>
  );
}

export function OnboardingOverview({
  snapshot,
  inApp = false,
  mode = "full",
  reconnectDevice = null
}: {
  snapshot: OnboardingSnapshot;
  inApp?: boolean;
  mode?: "full" | "reconnect";
  reconnectDevice?: {
    id: string;
    name: string;
    platform: string;
  } | null;
}) {
  const reconnecting = mode === "reconnect";
  const compactDeviceSetup = snapshot.hasAnthropic || snapshot.hasConnectedDevice;

  return (
    <div className="min-h-dvh text-zinc-50">
      {inApp ? null : <PublicNav />}
      <div className="mx-auto w-full max-w-6xl px-4 py-10">
        <div
          className={`grid grid-cols-1 gap-6 ${
            reconnecting ? "xl:grid-cols-[0.95fr_1.55fr]" : "xl:grid-cols-[1.05fr_1.45fr]"
          }`}
        >
          <section className="rounded-[32px] border border-white/10 bg-[linear-gradient(180deg,rgba(255,255,255,0.10),rgba(255,255,255,0.04))] p-6 shadow-[0_24px_90px_rgba(2,6,23,0.45)] backdrop-blur-xl">
            <div className="text-sm font-semibold tracking-tight text-white">TaskMesh</div>
            <div className="mt-4 inline-flex rounded-full border border-violet-400/30 bg-violet-500/15 px-3 py-1 text-xs font-medium uppercase tracking-[0.14em] text-violet-100">
              {reconnecting ? "Reconnect this computer" : "Your AI control center"}
            </div>
            <h1 className="mt-4 text-3xl font-semibold tracking-[-0.03em] text-white">
              {reconnecting
                ? "Get this already-installed computer talking to TaskMesh again."
                : "Set up your AI assistant without the technical hassle."}
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-zinc-300">
              {reconnecting
                ? "This flow is only for a computer that already has the connector installed. Wake it first, give it a few seconds to reconnect on its own, and only use the reconnect command if it still does not come back."
                : "TaskMesh gives you one clear place to connect your computer, connect your AI, choose what it is allowed to access, and start chatting. We are building the easy, trustworthy path first."}
            </p>

            {reconnecting ? (
              <div className="mt-5 space-y-3">
                {reconnectDevice ? (
                  <div className="rounded-[24px] border border-white/10 bg-white/5 p-4">
                    <div className="text-xs uppercase tracking-[0.14em] text-zinc-500">
                      Reconnect target
                    </div>
                    <div className="mt-2 text-sm font-medium text-white">
                      {reconnectDevice.name}
                    </div>
                    <div className="mt-1 text-xs text-zinc-400">
                      {reconnectDevice.platform}
                    </div>
                  </div>
                ) : null}
                <div className="rounded-[24px] border border-white/10 bg-white/5 p-4">
                  <div className="text-sm font-medium text-white">The simple recovery order</div>
                  <ol className="mt-3 space-y-2 text-sm text-zinc-300">
                    <li>1. Wake the computer and sign in normally.</li>
                    <li>2. Wait 10-20 seconds for the background connector to reconnect.</li>
                    <li>3. Refresh Devices and check for a fresh heartbeat.</li>
                    <li>4. Only use the reconnect command below if it still does not return.</li>
                  </ol>
                </div>
              </div>
            ) : (
              <div className="mt-5 flex flex-wrap items-center gap-3">
                <StatusBadge tone="success">
                  {snapshot.completedSteps} / {snapshot.totalSteps} steps complete
                </StatusBadge>
                <div className="text-xs text-zinc-400">
                  {snapshot.hasConnectedDevice
                    ? `${snapshot.connectedDeviceCount} connected device${
                        snapshot.connectedDeviceCount === 1 ? "" : "s"
                      }`
                    : "No connected computer yet"}
                </div>
              </div>
            )}

            {!reconnecting && !snapshot.hasPermissions ? (
              <div className="mt-6 grid grid-cols-1 gap-3">
                <StepCard
                  step="Step 1"
                  title="Create your account"
                  description="Your account keeps track of your setup, connected computers, AI settings, and chat history."
                  status={snapshot.hasAccount ? "current" : "later"}
                />
                <StepCard
                  step="Step 2"
                  title="Connect your computer"
                  description="Download the small connector, approve your computer in the browser, and let it run quietly in the background."
                  status={
                    snapshot.hasConnectedDevice
                      ? "current"
                      : snapshot.hasAccount
                        ? "current"
                        : "later"
                  }
                />
                <StepCard
                  step="Step 3"
                  title="Connect Anthropic"
                  description="Paste your Anthropic key, pick a model, and save it as your AI connection for v1."
                  status={
                    snapshot.hasPermissions
                      ? "current"
                      : snapshot.hasAnthropic
                        ? "next"
                        : "later"
                  }
                />
                <StepCard
                  step="Step 4"
                  title="Choose permissions"
                  description="Decide what your assistant can read or do on your computer, and what always needs your approval."
                  status={snapshot.hasPermissions ? "current" : "later"}
                />
              </div>
            ) : null}

            <div className="mt-6 text-xs leading-5 text-zinc-400">
              {reconnecting
                ? "This reconnect flow should feel smaller than first-time setup because the connector is already installed."
                : "The website is the control center. Device setup, permissions, provider connection, and chat all stay tied to your account."}
            </div>
          </section>

          <section className="space-y-6">
            <PairDeviceCard
              inApp={inApp}
              mode={mode}
              reconnectDeviceId={reconnectDevice?.id ?? null}
              emphasized={!compactDeviceSetup}
            />

            {!reconnecting && !compactDeviceSetup ? (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="rounded-[26px] border border-white/10 bg-white/5 p-4">
                  <div className="text-sm font-medium text-white">
                    How pairing works in this preview
                  </div>
                  <p className="mt-2 text-sm leading-6 text-zinc-300">
                    TaskMesh installs the connector first and then links that
                    computer to your account. If the automatic browser step does not
                    complete, use the reconnect command in this setup guide instead
                    of reinstalling the connector.
                  </p>
                </div>
                <div className="rounded-[26px] border border-white/10 bg-white/5 p-4">
                  <div className="text-sm font-medium text-white">
                    Why code pairing still exists
                  </div>
                  <p className="mt-2 text-sm leading-6 text-zinc-300">
                    It is the backup option if the browser cannot open, or if you
                    are setting things up in a more locked-down environment.
                  </p>
                </div>
              </div>
            ) : reconnecting ? (
              <div className="rounded-[26px] border border-white/10 bg-white/5 p-4">
                <div className="text-sm font-medium text-white">
                  Why this is not the full installer flow
                </div>
                <p className="mt-2 text-sm leading-6 text-zinc-300">
                  Reconnect is only for a computer that already has TaskMesh installed.
                  If the connector is fine, waking the computer should usually be enough.
                  The reconnect command is only the fallback when the heartbeat still does not come back.
                </p>
              </div>
            ) : (
              <div className="rounded-[26px] border border-white/10 bg-white/5 p-4">
                <div className="text-sm font-medium text-white">
                  Device setup stays available when you need it
                </div>
                <p className="mt-2 text-sm leading-6 text-zinc-300">
                  Your workspace is already moving past first-run onboarding. Use this area to add
                  another computer or recover one that stopped checking in, without all the extra
                  preview explanation.
                </p>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

