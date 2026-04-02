import Link from "next/link";
import { PublicNav } from "@/components/marketing/PublicNav";
import { PageHeader } from "@/components/ui/PageHeader";
import { SurfaceCard } from "@/components/ui/SurfaceCard";

const TROUBLESHOOTING_SECTIONS = [
  {
    title: "Installer finished but no device appears",
    body: "Most often, browser approval did not complete. Reopen setup, sign into the same TaskMesh account, and finish connecting the computer there.",
    actions: [
      { href: "/sign-in", label: "Sign in to connect" },
      { href: "/download", label: "Back to downloads" }
    ]
  },
  {
    title: "Browser pairing never opened",
    body: "If the connector installed but no approval tab opened, go back to setup in the browser and reconnect from there. On SSH sessions or locked-down environments, use the fallback code-pairing path instead.",
    actions: [
      { href: "/sign-in", label: "Open sign in" },
      { href: "/download", label: "Back to downloads" }
    ]
  },
  {
    title: "Device shows offline or heartbeat is stale",
    body: "The computer may be asleep, offline, or the background service may have stopped. If it should be online now, rerun setup or reinstall the connector.",
    actions: [
      { href: "/download", label: "Reinstall flow" },
      { href: "/sign-in", label: "Open dashboard sign in" }
    ]
  },
  {
    title: "Last local action failed",
    body: "Open Activity to see whether the last failure came from permissions, an unavailable file, or a connector-side issue. Then confirm the device is still online in Devices.",
    actions: [
      { href: "/sign-in", label: "Sign in to review" },
      { href: "/download", label: "Back to downloads" }
    ]
  }
];

export default function ConnectorTroubleshootingPage() {
  return (
    <div className="min-h-dvh text-zinc-50">
      <PublicNav />
      <main className="mx-auto w-full max-w-7xl px-4 py-16">
        <div className="space-y-6">
          <PageHeader
            eyebrow="Help"
            title="Connector troubleshooting"
            description="Use this page when install, pairing, or local connector behavior does not go as expected."
            actions={
              <Link
                href="/download"
                className="inline-flex items-center justify-center rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-sm font-medium text-zinc-100 transition hover:bg-white/10"
              >
                Back to downloads
              </Link>
            }
          />

          <SurfaceCard title="Fastest recovery order">
            <ol className="space-y-2 text-sm text-zinc-300">
              <li>1. Install or reopen TaskMesh from the public downloads page.</li>
              <li>2. Sign into the right TaskMesh account when you are ready to connect the computer.</li>
              <li>3. Check whether the computer appears in `Devices`.</li>
              <li>4. If not, reopen setup and reconnect the computer.</li>
              <li>5. If actions are failing, check `Activity` for the latest connector result.</li>
            </ol>
          </SurfaceCard>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {TROUBLESHOOTING_SECTIONS.map((section) => (
              <SurfaceCard key={section.title} title={section.title}>
                <p className="text-sm leading-6 text-zinc-300">{section.body}</p>
                <div className="mt-4 flex flex-wrap gap-3">
                  {section.actions.map((action) => (
                    <Link
                      key={action.href + action.label}
                      href={action.href}
                      className="inline-flex items-center justify-center rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-sm font-medium text-zinc-100 transition hover:bg-white/10"
                    >
                      {action.label}
                    </Link>
                  ))}
                </div>
              </SurfaceCard>
            ))}
          </div>

          <SurfaceCard title="What this page is for">
            <p className="text-sm leading-6 text-zinc-300">
              This troubleshooting guide is meant to support the preview installer
              flow while TaskMesh is still moving from shell-based install helpers to
              fully polished native installers. The web app remains the control
              center for recovery, re-pairing, and trust decisions after sign-in.
            </p>
          </SurfaceCard>

          <SurfaceCard
            title="Linux repair and uninstall"
            description="Linux now follows the same browser-approval flow as macOS, but the background service is managed through systemd user commands."
          >
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                <div className="text-sm font-medium text-white">Repair commands</div>
                <div className="mt-3 space-y-2 text-xs text-zinc-300">
                  <pre className="overflow-x-auto rounded-xl bg-zinc-950 p-3 text-zinc-100">
                    systemctl --user restart taskmesh-connector.service
                  </pre>
                  <pre className="overflow-x-auto rounded-xl bg-zinc-950 p-3 text-zinc-100">
                    journalctl --user -u taskmesh-connector.service -f
                  </pre>
                </div>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                <div className="text-sm font-medium text-white">Uninstall commands</div>
                <div className="mt-3 space-y-2 text-xs text-zinc-300">
                  <pre className="overflow-x-auto rounded-xl bg-zinc-950 p-3 text-zinc-100">
                    systemctl --user disable --now taskmesh-connector.service
                  </pre>
                  <pre className="overflow-x-auto rounded-xl bg-zinc-950 p-3 text-zinc-100">
                    rm -f ~/.config/systemd/user/taskmesh-connector.service
                  </pre>
                  <pre className="overflow-x-auto rounded-xl bg-zinc-950 p-3 text-zinc-100">
                    rm -rf ~/.local/share/taskmesh ~/.config/taskmesh
                  </pre>
                </div>
              </div>
            </div>
          </SurfaceCard>

          <SurfaceCard
            title="Windows repair and uninstall"
            description="Windows now follows the same browser-approval flow, but the background runtime is managed through a startup scheduled task in the preview installer."
          >
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                <div className="text-sm font-medium text-white">Repair commands</div>
                <div className="mt-3 space-y-2 text-xs text-zinc-300">
                  <pre className="overflow-x-auto rounded-xl bg-zinc-950 p-3 text-zinc-100">
                    Start-ScheduledTask -TaskName "TaskMesh Connector"
                  </pre>
                  <pre className="overflow-x-auto rounded-xl bg-zinc-950 p-3 text-zinc-100">
                    Get-ScheduledTask -TaskName "TaskMesh Connector"
                  </pre>
                </div>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                <div className="text-sm font-medium text-white">Uninstall commands</div>
                <div className="mt-3 space-y-2 text-xs text-zinc-300">
                  <pre className="overflow-x-auto rounded-xl bg-zinc-950 p-3 text-zinc-100">
                    Unregister-ScheduledTask -TaskName "TaskMesh Connector" -Confirm:$false
                  </pre>
                  <pre className="overflow-x-auto rounded-xl bg-zinc-950 p-3 text-zinc-100">
                    Remove-Item "$env:APPDATA\TaskMesh" -Recurse -Force
                  </pre>
                </div>
              </div>
            </div>
          </SurfaceCard>
        </div>
      </main>
    </div>
  );
}
