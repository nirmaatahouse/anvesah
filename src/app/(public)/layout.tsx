import { auth } from "@/server/auth";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { APP_CONFIG } from "@/config";
import type { BrandingConfig } from "@/types";

const defaultBranding: BrandingConfig = {
  name: APP_CONFIG.name,
  logoUrl: null,
  faviconUrl: null,
  primaryColor: "#0F172A",
  secondaryColor: "#7C3AED",
  isWhiteLabel: false,
};

export default async function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();

  return (
    <div className="flex flex-col min-h-screen">
      <Navbar
        user={
          session?.user
            ? {
                id: session.user.id ?? "",
                email: session.user.email ?? "",
                name: session.user.name ?? null,
                image: session.user.image ?? null,
                role: (session.user as { role?: string }).role ?? "USER",
                username: (session.user as { username?: string }).username ?? null,
              }
            : null
        }
        branding={defaultBranding}
      />
      <main className="flex-1">{children}</main>
      <Footer branding={defaultBranding} />
    </div>
  );
}
