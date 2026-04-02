import Link from "next/link";
import { getOnboardingSnapshot } from "@/lib/onboarding";
import { getServerSession } from "@/lib/session";

export default async function MacInstallCompletePage() {
  const session = await getServerSession();
  const snapshot = await getOnboardingSnapshot(session?.user.id);
  const isConnected = snapshot.hasConnectedDevice;

  return (
    <div className="min-h-dvh bg-zinc-50 text-zinc-950">
      <div className="mx-auto w-full max-w-3xl px-4 py-12">
        <div className="rounded-[28px] border border-zinc-200 bg-white p-8 shadow-sm">
          <div className="inline-flex rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700">
            macOS setup
          </div>

          <h1 className="mt-4 text-3xl font-semibold tracking-tight">
            TaskMesh is installed on this Mac
          </h1>

          <p className="mt-3 max-w-2xl text-sm leading-6 text-zinc-600">
            The connector is now on this Mac and has been started in the
            background. The only remaining step is connecting this Mac to your
            TaskMesh account so it appears in the dashboard.
          </p>

          <div
            className={`mt-5 rounded-2xl border p-4 text-sm ${
              isConnected
                ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                : "border-zinc-200 bg-zinc-50 text-zinc-700"
            }`}
          >
            {isConnected
              ? `TaskMesh already sees ${snapshot.connectedDeviceCount} connected device${
                  snapshot.connectedDeviceCount === 1 ? "" : "s"
                } on your account. If this Mac was the one you just installed, you can move straight into Devices or the dashboard.`
              : "TaskMesh does not see this Mac on your account yet. Open Setup and finish connecting it there. You do not need to reinstall."}
          </div>

          <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-3">
            {[
              {
                title: "1. Install finished",
                body: "TaskMesh placed the connector on this Mac and set it up to keep running in the background."
              },
              {
                title: "2. Open your dashboard",
                body: "Go back to TaskMesh in the browser and open Setup if this Mac does not already appear automatically."
              },
              {
                title: "3. Connect this Mac",
                body: "Once connected, this Mac appears in Devices and can use your saved permissions, approvals, and chat actions."
              }
            ].map((item) => (
              <div
                key={item.title}
                className="rounded-2xl border border-zinc-200 bg-zinc-50 p-4"
              >
                <div className="text-sm font-medium text-zinc-950">
                  {item.title}
                </div>
                <p className="mt-2 text-sm text-zinc-600">{item.body}</p>
              </div>
            ))}
          </div>

          <div className="mt-8 rounded-2xl border border-zinc-200 bg-zinc-50 p-5">
            <div className="text-sm font-medium text-zinc-950">
              What to do next
            </div>
            <p className="mt-2 text-sm text-zinc-600">
              Start with Setup. If this Mac is not already connected there, use
              the reconnect option shown in the app. Reinstalling should be the
              last resort, not the normal next step.
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              <Link
                href={isConnected ? "/devices" : "/setup"}
                className="inline-flex items-center justify-center rounded-xl bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800"
              >
                {isConnected ? "Open devices" : "Open setup"}
              </Link>
              <Link
                href={isConnected ? "/dashboard" : "/devices"}
                className="inline-flex items-center justify-center rounded-xl border border-zinc-200 bg-white px-4 py-2 text-sm font-medium text-zinc-800 hover:bg-zinc-50"
              >
                {isConnected ? "Open dashboard" : "View devices"}
              </Link>
            </div>
          </div>

          <p className="mt-6 text-xs text-zinc-500">
            This is still a preview-grade installer path. The final production
            macOS experience will use a signed and notarized package.
          </p>
        </div>
      </div>
    </div>
  );
}

