import { auth } from "@/server/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/db/prisma/client";
import { TenantSidebar } from "@/features/tenant/tenant-sidebar";

export default async function TenantLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  if (!session?.user) redirect("/login?callbackUrl=/tenant/dashboard");

  const membership = await prisma.userTenantMembership.findFirst({
    where: {
      userId: session.user.id,
      role: { in: ["ADMIN", "STAFF"] },
      status: "ACTIVE",
    },
    include: { tenant: true },
  });

  if (!membership) redirect("/dashboard");

  const tenant = membership.tenant;

  return (
    <div className="flex min-h-screen bg-muted/20">
      <TenantSidebar tenant={tenant} role={membership.role} />
      <main className="flex-1 p-6 min-w-0">{children}</main>
    </div>
  );
}
