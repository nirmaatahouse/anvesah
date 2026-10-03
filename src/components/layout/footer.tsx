import Link from "next/link";
import { Compass } from "lucide-react";
import type { BrandingConfig } from "@/types";

interface FooterProps {
  branding: BrandingConfig;
}

export function Footer({ branding }: FooterProps) {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-border bg-muted/30 mt-auto">
      <div className="container mx-auto px-4 max-w-7xl py-12">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
          {/* Brand */}
          <div className="col-span-2 md:col-span-1">
            <div className="flex items-center gap-2 font-bold mb-3">
              <div className="h-7 w-7 rounded-md gradient-brand flex items-center justify-center">
                <Compass className="h-3.5 w-3.5 text-white" />
              </div>
              <span>{branding.name}</span>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed">
              {branding.isWhiteLabel
                ? `Discover your next adventure with ${branding.name}.`
                : "Find your people. Take the trip. Explore the world together."}
            </p>
          </div>

          {/* Explore */}
          <div>
            <h4 className="font-semibold text-sm mb-3">Explore</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li><Link href="/discover" className="hover:text-foreground transition-colors">Discover Trips</Link></li>
              {!branding.isWhiteLabel && (
                <>
                  <li><Link href="/trips/create" className="hover:text-foreground transition-colors">Create a Trip</Link></li>
                  <li><Link href="/travelers" className="hover:text-foreground transition-colors">Find Travelers</Link></li>
                </>
              )}
              <li><Link href="/ai" className="hover:text-foreground transition-colors">AI Assistant</Link></li>
            </ul>
          </div>

          {/* Company */}
          <div>
            <h4 className="font-semibold text-sm mb-3">Company</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              {!branding.isWhiteLabel && (
                <>
                  <li><Link href="/about" className="hover:text-foreground transition-colors">About</Link></li>
                  <li><Link href="/how-it-works" className="hover:text-foreground transition-colors">How it works</Link></li>
                  <li><Link href="/pricing" className="hover:text-foreground transition-colors">Pricing</Link></li>
                </>
              )}
              <li><Link href="/safety" className="hover:text-foreground transition-colors">Safety</Link></li>
            </ul>
          </div>

          {/* Legal */}
          <div>
            <h4 className="font-semibold text-sm mb-3">Legal</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>
                <Link
                  href={branding.isWhiteLabel ? "#" : "/privacy"}
                  className="hover:text-foreground transition-colors"
                >
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link
                  href={branding.isWhiteLabel ? "#" : "/terms"}
                  className="hover:text-foreground transition-colors"
                >
                  Terms of Service
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-border flex flex-col sm:flex-row justify-between items-center gap-2 text-xs text-muted-foreground">
          <span>© {year} {branding.name}. All rights reserved.</span>
          {branding.isWhiteLabel && (
            <span>Powered by ANVESAH</span>
          )}
        </div>
      </div>
    </footer>
  );
}
