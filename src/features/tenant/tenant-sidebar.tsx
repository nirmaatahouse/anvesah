"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Package, Users, Settings, BarChart2, Tag } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Tenant } from "@prisma/client";

const NAV = [
  { href: "/tenant/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/tenant/trips", label: "Packages", icon: Package },
  { href: "/tenant/customers", label: "Customers", icon: Users },
  { href: "/tenant/analytics", label: "Analytics", icon: BarChart2 },
  { href: "/tenant/coupons", label: "Coupons", icon: Tag },
  { href: "/tenant/settings", label: "Settings", icon: Settings },
];

export function TenantSidebar({ tenant, role }: { tenant: Tenant; role: string }) {
  const pathname = usePathname();

  return (
    <aside className="w-56 shrink-0 bg-card border-r border-border min-h-screen flex flex-col">
      {/* Brand */}
      <div className="p-4 border-b border-border">
        <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Tenant Admin</p>
        <p className="font-semibold text-sm truncate">{tenant.name}</p>
        <p className="text-xs text-muted-foreground capitalize">{role.toLowerCase()}</p>
      </div>

      {/* Nav */}
      <nav className="flex-1 p-3 space-y-1">
        {NAV.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className={cn(
              "flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-colors",
              pathname === href
                ? "bg-primary/10 text-primary font-medium"
                : "text-muted-foreground hover:bg-accent hover:text-foreground"
            )}
          >
            <Icon className="h-4 w-4 flex-shrink-0" />
            {label}
          </Link>
        ))}
      </nav>

      <div className="p-3 border-t border-border">
        <Link
          href="/dashboard"
          className="flex items-center gap-2 px-3 py-2 text-xs text-muted-foreground hover:text-foreground transition-colors"
        >
          ← Back to main app
        </Link>
      </div>
    </aside>
  );
}
