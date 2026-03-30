import type { ReactNode } from "react";
import { AppShell } from "@/components/nav/AppShell";

export default function AppGroupLayout({ children }: { children: ReactNode }) {
  return <AppShell>{children}</AppShell>;
}

