import Link from "next/link";
import { PageHeader } from "@/components/ui/PageHeader";
import { SurfaceCard } from "@/components/ui/SurfaceCard";

const TROUBLESHOOTING_SECTIONS = [
  {
    title: "Installed but device is missing",
    body: "If the connector is already installed but the device does not appear in Devices, open Setup and use the reconnect flow there. You should not need to reinstall just to pair again.",
    actions: [
      { href: "/setup", label: "Open setup" },
      { href: "/devices", label: "View devices" }
    ]
  },
  {
    title: "Wrong device targeted in chat",
    body: "Each chat can point at a different connected computer. Open Chat and switch the target device before you send another local-action request.",
    actions: [
      { href: "/chat", label: "Open chat" },
      { href: "/activity", label: "Review activity" }
    ]
  },
  {
    title: "Device is stale or offline",
    body: "If a device should be online but its heartbeat looks stale, wake that computer first and give the background connector a moment to reconnect. Reconnect from Setup only if it still does not return. You should not need to reinstall just to get the heartbeat back.",
    actions: [
      { href: "/devices", label: "Check devices" },
      { href: "/setup", label: "Reconnect device" }
    ]
  },
  {
    title: "A local action failed",
    body: "Open Activity to see which chat and which device the request was tied to, then confirm permissions and connector health before trying again.",
    actions: [
      { href: "/activity", label: "Open activity" },
      { href: "/permissions", label: "Review permissions" }
    ]
  }
];

export default function HelpPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Support"
        title="Help"
        description="Troubleshooting should stay inside the dashboard so users can reconnect devices, inspect failures, and recover without bouncing back to the public site."
      />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <SurfaceCard title="Fastest recovery order">
          <ol className="space-y-2 text-sm text-zinc-300">
            <li>1. Check the target device in Chat or Devices.</li>
            <li>2. Wake the computer and give the background connector time to reconnect.</li>
            <li>3. Confirm the connector heartbeat is fresh again.</li>
            <li>4. Reconnect from Setup only if the installed device still does not return.</li>
            <li>5. Review Activity for the exact chat and device context.</li>
          </ol>
        </SurfaceCard>
        <SurfaceCard title="Most common cause">
          <p className="text-sm leading-6 text-zinc-300">
            In this preview, the most common issue is not installation itself, but
            pairing or reconnecting the already-installed connector to the right
            account and device target.
          </p>
        </SurfaceCard>
        <SurfaceCard title="Where to fix things">
          <p className="text-sm leading-6 text-zinc-300">
            `Setup` reconnects devices, `Devices` shows connector health, `Chat`
            chooses the control target, and `Activity` shows what happened on which
            device.
          </p>
        </SurfaceCard>
      </div>

      <SurfaceCard
        title="The normal day-to-day flow"
        description="TaskMesh should feel boring in the best way: connect once, wake the computer when you need it, and chat when it is online."
      >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="rounded-[24px] border border-white/10 bg-white/5 p-4">
            <div className="text-sm font-medium text-white">Connect once</div>
            <p className="mt-2 text-sm leading-6 text-zinc-300">
              Install the connector one time and pair that computer to your account.
            </p>
          </div>
          <div className="rounded-[24px] border border-white/10 bg-white/5 p-4">
            <div className="text-sm font-medium text-white">Wake it when needed</div>
            <p className="mt-2 text-sm leading-6 text-zinc-300">
              Open the computer, wait a few seconds, and let the background connector reconnect on its own.
            </p>
          </div>
          <div className="rounded-[24px] border border-white/10 bg-white/5 p-4">
            <div className="text-sm font-medium text-white">Leave it alone after</div>
            <p className="mt-2 text-sm leading-6 text-zinc-300">
              You normally do not need to shut TaskMesh down. Let the computer sleep normally and use reconnect only if the heartbeat does not return later.
            </p>
          </div>
        </div>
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
                  className="inline-flex items-center justify-center rounded-2xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-medium text-zinc-100 transition hover:bg-white/10"
                >
                  {action.label}
                </Link>
              ))}
            </div>
          </SurfaceCard>
        ))}
      </div>

      <SurfaceCard
        title="Need the public docs too?"
        description="The public troubleshooting page still exists for download-first visitors, but signed-in users should not need to leave the dashboard shell for normal recovery."
      >
        <Link
          href="/docs/connector-troubleshooting"
          className="inline-flex items-center justify-center rounded-2xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-medium text-zinc-100 transition hover:bg-white/10"
        >
          Open public troubleshooting docs
        </Link>
      </SurfaceCard>
    </div>
  );
}
