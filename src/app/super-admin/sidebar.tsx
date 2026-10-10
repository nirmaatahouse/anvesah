"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Users, Building2, Map, Brain, Settings, Flag, Compass } from "lucide-react";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/super-admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { href: "/super-admin/users", label: "Users", icon: Users },
  { href: "/super-admin/trips", label: "Trips", icon: Map },
  { href: "/super-admin/tenants", label: "Tenants", icon: Building2 },
  { href: "/super-admin/ai", label: "AI Control", icon: Brain },
  { href: "/super-admin/flags", label: "Feature Flags", icon: Flag },
  { href: "/super-admin/settings", label: "Settings", icon: Settings },
];

export function SuperAdminSidebar() {
  const pathname = usePathname();

  return (
    <aside className="w-60 bg-card border-r border-border flex flex-col flex-shrink-0">
      <div className="p-4 border-b border-border">
        <Link href="/super-admin" className="flex items-center gap-2.5 font-bold">
          <div className="h-7 w-7 rounded-lg gradient-brand flex items-center justify-center">
            <Compass className="h-3.5 w-3.5 text-white" />
          </div>
          <div>
            <p className="text-sm font-semibold leading-none">ANVESAH</p>
            <p className="text-[10px] text-muted-foreground font-normal mt-0.5">Super Admin</p>
          </div>
        </Link>
      </div>

      <nav className="flex-1 p-3 space-y-0.5">
        {navItems.map(({ href, label, icon: Icon, exact }) => {
          const active = exact ? pathname === href : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors",
                active
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:text-foreground hover:bg-accent/50"
              )}
            >
              <Icon className="h-4 w-4" />
              {label}
            </Link>
          );
        })}
      </nav>

      <div className="p-3 border-t border-border">
        <Link
          href="/"
          className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-muted-foreground hover:text-foreground hover:bg-accent/50 transition-colors"
        >
          ← Back to platform
        </Link>
      </div>
    </aside>
  );
}
