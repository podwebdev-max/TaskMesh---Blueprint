import Link from "next/link";
import type { ReactNode } from "react";
import { PublicNav } from "@/components/marketing/PublicNav";

export function AuthCard({
  title,
  description,
  children,
  footer
}: {
  title: string;
  description: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div className="min-h-dvh text-zinc-50">
      <PublicNav />
      <div className="mx-auto flex w-full max-w-5xl items-center px-4 py-10">
        <div className="grid w-full grid-cols-1 gap-6 xl:grid-cols-[1.05fr_0.95fr]">
          <section className="rounded-[32px] border border-white/10 bg-[linear-gradient(180deg,rgba(255,255,255,0.10),rgba(255,255,255,0.04))] p-6 shadow-[0_24px_90px_rgba(2,6,23,0.45)] backdrop-blur-xl">
            <div className="text-sm font-semibold tracking-tight text-white">
              TaskMesh
            </div>
            <div className="mt-4 inline-flex rounded-full border border-violet-400/30 bg-violet-500/15 px-3 py-1 text-xs font-medium uppercase tracking-[0.14em] text-violet-100">
              Premium AI workspace access
            </div>
            <h1 className="mt-4 text-3xl font-semibold tracking-[-0.03em] text-white">{title}</h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-zinc-300">
              {description}
            </p>

            <div className="mt-8 rounded-[26px] border border-white/10 bg-white/5 p-5">
              {children}
            </div>

            {footer ? <div className="mt-4">{footer}</div> : null}
          </section>

          <section className="space-y-4 rounded-[32px] border border-white/10 bg-[linear-gradient(180deg,rgba(255,255,255,0.10),rgba(255,255,255,0.04))] p-6 shadow-[0_24px_90px_rgba(2,6,23,0.45)] backdrop-blur-xl">
            <div>
              <div className="text-sm font-medium text-white">
                Why this sign-in flow stays simple
              </div>
              <p className="mt-2 text-sm leading-6 text-zinc-300">
                V1 is focused on the cleanest serious setup path: account,
                connector, Anthropic, permissions, then chat.
              </p>
            </div>

            <div className="rounded-[26px] border border-white/10 bg-white/5 p-4">
              <div className="text-sm font-medium text-white">
                What happens after sign in
              </div>
              <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-zinc-200">
                <li>Your onboarding progress becomes account-linked</li>
                <li>Provider connections can be stored in the database</li>
                <li>Paired devices can belong to a real user</li>
              </ul>
            </div>

            <div className="rounded-[26px] border border-white/10 bg-white/5 p-4">
              <div className="text-sm font-medium text-white">
                Not ready to sign in?
              </div>
              <p className="mt-2 text-sm leading-6 text-zinc-300">
                You can still look at the setup flow and product shell.
              </p>
              <Link
                href="/download"
                className="mt-3 inline-flex items-center justify-center rounded-2xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-medium text-zinc-100 transition hover:bg-white/10"
              >
                View downloads
              </Link>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

