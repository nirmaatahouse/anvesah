import { auth } from "@/server/auth";
import { redirect } from "next/navigation";
import { Navbar } from "@/components/layout/navbar";
import { APP_CONFIG } from "@/config";
import type { BrandingConfig } from "@/types";

const branding: BrandingConfig = {
  name: APP_CONFIG.name,
  logoUrl: null,
  faviconUrl: null,
  primaryColor: "#0F172A",
  secondaryColor: "#7C3AED",
  isWhiteLabel: false,
};

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  if (!session?.user) redirect("/login?callbackUrl=/dashboard");

  const user = {
    id: session.user.id ?? "",
    email: session.user.email ?? "",
    name: session.user.name ?? null,
    image: session.user.image ?? null,
    role: (session.user as { role?: string }).role ?? "USER",
    username: (session.user as { username?: string }).username ?? null,
  };

  return (
    <div className="flex flex-col min-h-screen">
      <Navbar user={user} branding={branding} />
      <main className="flex-1 bg-muted/20">{children}</main>
    </div>
  );
}
