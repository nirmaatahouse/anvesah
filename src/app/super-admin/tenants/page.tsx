import { Metadata } from "next";
import { prisma } from "@/db/prisma/client";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Tenants | Super Admin" };

export default async function TenantsPage() {
  const tenants = await prisma.tenant.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      slug: true,
      type: true,
      status: true,
      customDomain: true,
      createdAt: true,
      _count: { select: { trips: true, memberships: true } },
    },
  });

  const STATUS_COLORS: Record<string, string> = {
    ACTIVE: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400",
    PENDING: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400",
    SUSPENDED: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
  };

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Tenants</h1>
        <p className="text-muted-foreground text-sm mt-1">{tenants.length} tenants</p>
      </div>

      <div className="rounded-xl border border-border bg-card overflow-hidden">
        {tenants.length === 0 ? (
          <p className="text-center text-muted-foreground py-12 text-sm">No tenants yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/40">
                  <th className="text-left px-4 py-3 font-medium text-muted-foreground">Tenant</th>
                  <th className="text-left px-4 py-3 font-medium text-muted-foreground">Type</th>
                  <th className="text-center px-4 py-3 font-medium text-muted-foreground">Status</th>
                  <th className="text-center px-4 py-3 font-medium text-muted-foreground">Trips</th>
                  <th className="text-center px-4 py-3 font-medium text-muted-foreground">Members</th>
                  <th className="text-left px-4 py-3 font-medium text-muted-foreground">Created</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {tenants.map((tenant) => (
                  <tr key={tenant.id} className="hover:bg-muted/20 transition-colors">
                    <td className="px-4 py-3">
                      <p className="font-medium">{tenant.name}</p>
                      <p className="text-xs text-muted-foreground">/{tenant.slug}{tenant.customDomain ? ` · ${tenant.customDomain}` : ""}</p>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{tenant.type}</td>
                    <td className="px-4 py-3 text-center">
                      <span className={`inline-block text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_COLORS[tenant.status] ?? "bg-muted text-muted-foreground"}`}>
                        {tenant.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center tabular-nums">{tenant._count.trips}</td>
                    <td className="px-4 py-3 text-center tabular-nums">{tenant._count.memberships}</td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">
                      {new Date(tenant.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
