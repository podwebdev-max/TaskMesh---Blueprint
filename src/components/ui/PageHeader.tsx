import type { ReactNode } from "react";

export function PageHeader({
  eyebrow,
  title,
  description,
  actions
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-5 border-b border-white/10 pb-6 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {eyebrow ? (
          <div className="text-[11px] font-medium uppercase tracking-[0.24em] text-violet-200/80">
            {eyebrow}
          </div>
        ) : null}
        <div className="mt-2 text-3xl font-semibold tracking-[-0.03em] text-white md:text-4xl">
          {title}
        </div>
        {description ? (
          <p className="mt-3 max-w-3xl text-sm leading-7 text-zinc-300">{description}</p>
        ) : null}
      </div>
      {actions ? (
        <div className="flex flex-wrap items-center gap-2 sm:justify-end">{actions}</div>
      ) : null}
    </div>
  );
}

