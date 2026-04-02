import Link from "next/link";
import { getOnboardingSnapshot } from "@/lib/onboarding";
import { getServerSession } from "@/lib/session";

export default async function LinuxInstallCompletePage() {
  const session = await getServerSession();
  const snapshot = await getOnboardingSnapshot(session?.user.id);
  const isConnected = snapshot.hasConnectedDevice;

  return (
    <div className="min-h-dvh bg-zinc-50 text-zinc-950">
      <div className="mx-auto w-full max-w-3xl px-4 py-12">
        <div className="rounded-[28px] border border-zinc-200 bg-white p-8 shadow-sm">
          <div className="inline-flex rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700">
            Linux setup
          </div>

          <h1 className="mt-4 text-3xl font-semibold tracking-tight">
            TaskMesh is installed on this Linux computer
          </h1>

          <p className="mt-3 max-w-2xl text-sm leading-6 text-zinc-600">
            The connector is now on this computer and has been started as a
            background user service. The only remaining step is connecting this
            computer to your TaskMesh account.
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
                } on your account. If this Linux computer was the one you just installed, you can move straight into Devices or the dashboard.`
              : "TaskMesh does not see this Linux computer on your account yet. Open Setup and finish connecting it there. You do not need to reinstall."}
          </div>

          <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-3">
            {[
              {
                title: "1. Install finished",
                body: "TaskMesh placed the connector on this computer and set it up to keep running in the background."
              },
              {
                title: "2. Open your dashboard",
                body: "Go back to TaskMesh in the browser and open Setup if this computer does not already appear automatically."
              },
              {
                title: "3. Connect this computer",
                body: "Once connected, this computer appears in Devices and can use your saved permissions, approvals, and chat actions."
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
              Start with Setup. If this Linux computer is not already connected
              there, use the reconnect option shown in the app. Reinstalling
              should be the last resort, not the normal next step.
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              <Link
                href={isConnected ? "/devices" : "/setup"}
                className="inline-flex items-center justify-center rounded-xl bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800"
              >
                {isConnected ? "Open devices" : "Open setup"}
              </Link>
              <Link
                href={isConnected ? "/dashboard" : "/docs/connector-troubleshooting"}
                className="inline-flex items-center justify-center rounded-xl border border-zinc-200 bg-white px-4 py-2 text-sm font-medium text-zinc-800 hover:bg-zinc-50"
              >
                {isConnected ? "Open dashboard" : "Open troubleshooting"}
              </Link>
            </div>
          </div>

          <div className="mt-6 rounded-2xl border border-zinc-200 bg-zinc-50 p-5">
            <div className="text-sm font-medium text-zinc-950">
              Linux service commands
            </div>
            <p className="mt-2 text-sm text-zinc-600">
              Most users should not need these, but they help when verifying the
              preview installer flow.
            </p>
            <div className="mt-3 space-y-2 text-xs text-zinc-600">
              <pre className="overflow-x-auto rounded-xl bg-zinc-950 p-3 text-zinc-100">
                systemctl --user status taskmesh-connector.service
              </pre>
              <pre className="overflow-x-auto rounded-xl bg-zinc-950 p-3 text-zinc-100">
                journalctl --user -u taskmesh-connector.service -f
              </pre>
            </div>
          </div>

          <div className="mt-6 rounded-2xl border border-zinc-200 bg-zinc-50 p-5">
            <div className="text-sm font-medium text-zinc-950">
              Repair or uninstall
            </div>
            <p className="mt-2 text-sm text-zinc-600">
              If this Linux computer does not connect cleanly, you can restart or
              remove the user service and then rerun the installer from TaskMesh.
            </p>
            <div className="mt-3 space-y-2 text-xs text-zinc-600">
              <pre className="overflow-x-auto rounded-xl bg-zinc-950 p-3 text-zinc-100">
                systemctl --user restart taskmesh-connector.service
              </pre>
              <pre className="overflow-x-auto rounded-xl bg-zinc-950 p-3 text-zinc-100">
                systemctl --user disable --now taskmesh-connector.service
              </pre>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
