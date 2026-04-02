"use client";

import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";

export function SignOutButton() {
  const router = useRouter();

  return (
    <button
      type="button"
      className="inline-flex w-full items-center justify-center rounded-2xl border border-white/10 bg-white/5 px-3 py-2.5 text-sm font-medium text-zinc-100 transition hover:bg-white/10"
      onClick={async () => {
        await authClient.signOut({
          fetchOptions: {
            onSuccess: () => {
              router.push("/sign-in");
              router.refresh();
            }
          }
        });
      }}
    >
      Sign out
    </button>
  );
}

