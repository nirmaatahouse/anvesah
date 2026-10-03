import { auth } from "@/server/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/db/prisma/client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatCurrency } from "@/lib/utils";
import { PlusCircle, Eye, Users, Edit } from "lucide-react";
import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Packages | Tenant Admin" };

export default async function TenantTripsPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const membership = await prisma.userTenantMembership.findFirst({
    where: { userId: session.user.id, role: { in: ["ADMIN", "STAFF"] }, status: "ACTIVE" },
  });
  if (!membership) redirect("/dashboard");

  const packages = await prisma.trip.findMany({
    where: { tenantId: membership.tenantId },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Packages</h1>
          <p className="text-sm text-muted-foreground mt-1">{packages.length} total packages</p>
        </div>
        <Link href="/tenant/trips/create">
          <Button className="gradient-brand text-white border-0">
            <PlusCircle className="h-4 w-4 mr-1.5" />
            New Package
          </Button>
        </Link>
      </div>

      {packages.length === 0 ? (
        <div className="bg-card border border-border rounded-xl p-12 text-center">
          <p className="text-muted-foreground mb-4">No packages yet. Create your first package to get started.</p>
          <Link href="/tenant/trips/create">
            <Button variant="outline">Create first package</Button>
          </Link>
        </div>
      ) : (
        <div className="bg-card border border-border rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead className="border-b border-border bg-muted/30">
              <tr>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground">Package</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground hidden sm:table-cell">Price</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground hidden md:table-cell">Views</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground hidden md:table-cell">Filled</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground">Status</th>
                <th className="text-right px-4 py-3 font-medium text-muted-foreground">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {packages.map((pkg) => (
                <tr key={pkg.id} className="hover:bg-muted/20 transition-colors">
                  <td className="px-4 py-3">
                    <p className="font-medium line-clamp-1">{pkg.title}</p>
                    <p className="text-xs text-muted-foreground">{pkg.destination} · {pkg.duration}d</p>
                  </td>
                  <td className="px-4 py-3 hidden sm:table-cell text-muted-foreground">
                    {pkg.priceMin ? formatCurrency(Number(pkg.priceMin), pkg.currency, true) : "—"}
                  </td>
                  <td className="px-4 py-3 hidden md:table-cell">
                    <span className="flex items-center gap-1 text-muted-foreground">
                      <Eye className="h-3.5 w-3.5" />
                      {pkg.viewCount}
                    </span>
                  </td>
                  <td className="px-4 py-3 hidden md:table-cell">
                    <span className="flex items-center gap-1 text-muted-foreground">
                      <Users className="h-3.5 w-3.5" />
                      {pkg.currentParticipants}/{pkg.capacity}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={pkg.status === "PUBLISHED" ? "default" : "secondary"} className="text-xs">
                      {pkg.status}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link href={`/trips/${pkg.id}`}>
                      <Button variant="ghost" size="sm" className="h-8">
                        <Edit className="h-3.5 w-3.5" />
                      </Button>
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
