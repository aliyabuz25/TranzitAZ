import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { AdminShell } from "@/components/admin/AdminShell";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();

  if (!user || user.status === "BLOCKED" || user.role !== "ADMIN") {
    redirect("/auth");
  }

  const initial = (user.firstName?.[0] || user.email?.[0] || "A").toUpperCase();

  return (
    <AdminShell userEmail={user.email} userInitial={initial}>
      {children}
    </AdminShell>
  );
}
