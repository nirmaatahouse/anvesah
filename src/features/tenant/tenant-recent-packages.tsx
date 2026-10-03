import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatCurrency } from "@/lib/utils";
import { Eye, Users, PlusCircle } from "lucide-react";
import type { TripWithMeta } from "@/types";

export function TenantRecentPackages({
  packages,
  tenantId,
}: {
  packages: TripWithMeta[];
  tenantId: string;
}) {
  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-semibold text-lg">Recent Packages</h2>
        <div className="flex gap-2">
          <Link href="/tenant/trips">
            <Button variant="outline" size="sm">View all</Button>
          </Link>
          <Link href="/tenant/trips/create">
            <Button size="sm" className="gradient-brand text-white border-0">
              <PlusCircle className="h-4 w-4 mr-1.5" />
              New Package
            </Button>
          </Link>
        </div>
      </div>

      {packages.length === 0 ? (
        <div className="bg-card border border-border rounded-xl p-8 text-center">
          <p className="text-muted-foreground text-sm">No packages yet. Create your first package!</p>
        </div>
      ) : (
        <div className="bg-card border border-border rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead className="border-b border-border bg-muted/30">
              <tr>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground">Package</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground hidden sm:table-cell">Price</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground hidden md:table-cell">Views</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground hidden md:table-cell">Bookings</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {packages.map((pkg) => (
                <tr key={pkg.id} className="hover:bg-muted/20 transition-colors">
                  <td className="px-4 py-3">
                    <Link href={`/trips/${pkg.id}`} className="font-medium hover:text-primary transition-colors line-clamp-1">
                      {pkg.title}
                    </Link>
                    <p className="text-xs text-muted-foreground mt-0.5">{pkg.destination}</p>
                  </td>
                  <td className="px-4 py-3 hidden sm:table-cell text-muted-foreground">
                    {pkg.priceMin
                      ? formatCurrency(Number(pkg.priceMin), pkg.currency, true)
                      : "—"}
                  </td>
                  <td className="px-4 py-3 hidden md:table-cell">
                    <span className="flex items-center gap-1 text-muted-foreground">
                      <Eye className="h-3.5 w-3.5" />
                      {pkg.viewCount ?? 0}
                    </span>
                  </td>
                  <td className="px-4 py-3 hidden md:table-cell">
                    <span className="flex items-center gap-1 text-muted-foreground">
                      <Users className="h-3.5 w-3.5" />
                      {pkg.currentParticipants}/{pkg.capacity}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <Badge
                      variant={pkg.status === "PUBLISHED" ? "default" : "secondary"}
                      className="text-xs"
                    >
                      {pkg.status}
                    </Badge>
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
