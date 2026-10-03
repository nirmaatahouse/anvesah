import Link from "next/link";
import { Compass } from "lucide-react";
import { APP_CONFIG } from "@/config";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2">
      {/* Left panel — brand */}
      <div className="hidden lg:flex gradient-hero text-white flex-col justify-between p-12 relative overflow-hidden">
        <div className="absolute inset-0 bg-[url('/grid.svg')] opacity-10 pointer-events-none" />

        <Link href="/" className="flex items-center gap-2.5 font-bold text-xl relative z-10">
          <div className="h-8 w-8 rounded-lg bg-white/20 flex items-center justify-center">
            <Compass className="h-4 w-4 text-white" />
          </div>
          <span>{APP_CONFIG.name}</span>
        </Link>

        <div className="relative z-10">
          <blockquote className="text-3xl font-bold leading-tight mb-4">
            &ldquo;Find your people.<br />Take the trip.&rdquo;
          </blockquote>
          <p className="text-white/60 text-sm max-w-xs">
            Join thousands of travelers discovering, connecting, and exploring the world together.
          </p>
        </div>

        <div className="flex gap-3 relative z-10">
          {["🏔️ Ladakh", "🇻🇳 Vietnam", "🌺 Bali", "🏰 Rajasthan"].map((dest) => (
            <div
              key={dest}
              className="text-xs bg-white/10 rounded-full px-3 py-1.5 text-white/70"
            >
              {dest}
            </div>
          ))}
        </div>
      </div>

      {/* Right panel — form */}
      <div className="flex flex-col items-center justify-center p-8">
        {/* Mobile logo */}
        <Link href="/" className="flex items-center gap-2 font-bold mb-8 lg:hidden">
          <div className="h-7 w-7 rounded-lg gradient-brand flex items-center justify-center">
            <Compass className="h-3.5 w-3.5 text-white" />
          </div>
          <span>{APP_CONFIG.name}</span>
        </Link>

        <div className="w-full max-w-sm">{children}</div>
      </div>
    </div>
  );
}
