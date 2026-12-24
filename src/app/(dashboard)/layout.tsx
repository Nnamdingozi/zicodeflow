
import type { ReactNode } from "react";
import { requireUser } from "@/lib/session";
import { SignOutButton } from "@/components/sign-out-button";
import { DashboardShell } from "@/components/dashboard-shell";

export default async function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  const user = await requireUser();

  return (
    <DashboardShell
      email={user.email}
      signOut={<SignOutButton />}
    >
      {children}
    </DashboardShell>
  );
}
