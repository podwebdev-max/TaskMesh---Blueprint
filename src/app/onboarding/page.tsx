import Link from "next/link";
import { PairDeviceCard } from "@/components/onboarding/PairDeviceCard";

export default function OnboardingPage() {
  return (
    <div className="min-h-dvh bg-zinc-50 text-zinc-950">
      <div className="mx-auto w-full max-w-3xl px-4 py-10">
        <div className="rounded-2xl border border-zinc-200 bg-white p-6">
          <div className="text-sm font-semibold tracking-tight">TaskMesh</div>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight">
            Welcome
          </h1>
          <p className="mt-2 text-sm text-zinc-600">
            This is a web-first personal AI agent platform. You stay in control
            of permissions, device access, and model keys.
          </p>

          <div className="mt-6 grid grid-cols-1 gap-3">
            <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4">
              <div className="text-sm font-medium">Step 1 — Create account</div>
              <div className="mt-1 text-sm text-zinc-600">
                Not wired yet (Phase 1).
              </div>
            </div>
            <PairDeviceCard />
            <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4">
              <div className="text-sm font-medium">
                Step 3 — Connect an AI provider
              </div>
              <div className="mt-1 text-sm text-zinc-600">
                Provider setup UI lands in Phase 2.
              </div>
            </div>
            <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4">
              <div className="text-sm font-medium">
                Step 4 — Choose permissions
              </div>
              <div className="mt-1 text-sm text-zinc-600">
                Permission profiles + approvals land in Phase 5.
              </div>
            </div>
          </div>

          <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-zinc-600">
              You can explore the UI now; data wiring comes next.
            </p>
            <Link
              href="/dashboard"
              className="inline-flex items-center justify-center rounded-xl bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800"
            >
              Continue to dashboard
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

