import type { ReactNode } from "react";

export function EmptyState({
  title,
  description,
  action
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="rounded-[28px] border border-dashed border-white/15 bg-white/5 px-6 py-10 text-center backdrop-blur">
      <div className="text-sm font-medium text-white">{title}</div>
      <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-zinc-300">{description}</p>
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

