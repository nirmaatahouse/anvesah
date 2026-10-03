import { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, MapPin, Calendar, Users, Sparkles, Star, Shield, Compass } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { APP_CONFIG } from "@/config";

export const metadata: Metadata = {
  title: `${APP_CONFIG.name} — Find Your People. Take the Trip.`,
  description: APP_CONFIG.description,
};

const trendingDestinations = [
  { name: "Vietnam", emoji: "🇻🇳", trips: 24 },
  { name: "Rajasthan", emoji: "🏰", trips: 18 },
  { name: "Ladakh", emoji: "🏔️", trips: 31 },
  { name: "Bali", emoji: "🌺", trips: 15 },
  { name: "Meghalaya", emoji: "🌿", trips: 12 },
  { name: "Spiti Valley", emoji: "❄️", trips: 9 },
];

const howItWorks = [
  {
    step: "01",
    title: "Create or find a trip",
    description: "Post your trip idea with dates, budget, and style — or discover trips going where you want to go.",
  },
  {
    step: "02",
    title: "Match with compatible travelers",
    description: "Our AI-powered matching shows you trips and travelers that actually fit your interests and travel style.",
  },
  {
    step: "03",
    title: "Build your group and travel",
    description: "Chat, plan, split expenses, and make the journey together. Reviews and verified profiles build trust.",
  },
];

const trustSignals = [
  { icon: Shield, label: "Verified profiles" },
  { icon: Star, label: "Traveler reviews" },
  { icon: Users, label: "Group planning tools" },
  { icon: Sparkles, label: "AI travel assistant" },
];

export default function HomePage() {
  return (
    <div>
      {/* ─── HERO ──────────────────────────────────────────────────── */}
      <section className="relative gradient-hero text-white overflow-hidden">
        <div className="absolute inset-0 bg-[url('/grid.svg')] opacity-10 pointer-events-none" />

        <div className="container mx-auto px-4 max-w-7xl pt-20 pb-24 relative">
          <div className="max-w-3xl mx-auto text-center">
            <Badge className="bg-white/10 text-white border-white/20 mb-6 text-sm px-3 py-1">
              <Sparkles className="h-3.5 w-3.5 mr-1.5" />
              AI-Powered Travel Matching
            </Badge>

            <h1 className="text-5xl md:text-6xl lg:text-7xl font-bold tracking-tight mb-6 text-balance leading-[1.1]">
              Find your people.
              <br />
              Take the trip.
            </h1>

            <p className="text-xl text-white/75 mb-10 max-w-2xl mx-auto leading-relaxed">
              Discover travelers going where you&apos;re going, build a group, and make the journey together.
            </p>

            {/* Search bar */}
            <div className="glass rounded-2xl p-3 max-w-2xl mx-auto mb-8">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <div className="flex items-center gap-2 bg-white/5 rounded-xl px-4 py-3">
                  <MapPin className="h-4 w-4 text-white/50 flex-shrink-0" />
                  <input
                    type="text"
                    placeholder="Where to?"
                    className="bg-transparent text-sm text-white placeholder:text-white/40 outline-none w-full"
                  />
                </div>
                <div className="flex items-center gap-2 bg-white/5 rounded-xl px-4 py-3">
                  <Calendar className="h-4 w-4 text-white/50 flex-shrink-0" />
                  <input
                    type="text"
                    placeholder="When?"
                    className="bg-transparent text-sm text-white placeholder:text-white/40 outline-none w-full"
                  />
                </div>
                <Button
                  asChild
                  className="gradient-brand border-0 rounded-xl h-full text-sm font-semibold"
                >
                  <Link href="/discover">
                    Search Trips
                    <ArrowRight className="h-4 w-4 ml-1.5" />
                  </Link>
                </Button>
              </div>
            </div>

            <div className="flex flex-wrap justify-center gap-3">
              <Button
                variant="ghost"
                asChild
                className="text-white/80 hover:text-white hover:bg-white/10"
              >
                <Link href="/trips/create">
                  <Compass className="h-4 w-4 mr-2" />
                  Create a trip
                </Link>
              </Button>
              <Button
                variant="ghost"
                asChild
                className="text-white/80 hover:text-white hover:bg-white/10"
              >
                <Link href="/ai">
                  <Sparkles className="h-4 w-4 mr-2" />
                  Ask AI
                </Link>
              </Button>
            </div>
          </div>
        </div>

        {/* Wave divider */}
        <div className="absolute bottom-0 left-0 right-0">
          <svg viewBox="0 0 1440 60" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full">
            <path d="M0 60L1440 60L1440 30C1200 60 720 0 0 30L0 60Z" fill="hsl(var(--background))" />
          </svg>
        </div>
      </section>

      {/* ─── TRENDING DESTINATIONS ─────────────────────────────────── */}
      <section className="py-16 container mx-auto px-4 max-w-7xl">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-2xl font-bold">Trending Destinations</h2>
            <p className="text-muted-foreground text-sm mt-1">Popular trips being planned right now</p>
          </div>
          <Button variant="ghost" asChild className="text-sm">
            <Link href="/discover">
              View all <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </Link>
          </Button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
          {trendingDestinations.map((dest) => (
            <Link
              key={dest.name}
              href={`/discover?destination=${encodeURIComponent(dest.name)}`}
              className="group flex flex-col items-center gap-2 p-4 rounded-2xl border border-border bg-card hover:border-primary/30 hover:bg-accent/30 transition-all"
            >
              <span className="text-3xl">{dest.emoji}</span>
              <span className="font-medium text-sm">{dest.name}</span>
              <span className="text-xs text-muted-foreground">{dest.trips} trips</span>
            </Link>
          ))}
        </div>
      </section>

      {/* ─── HOW IT WORKS ──────────────────────────────────────────── */}
      <section className="py-16 bg-muted/30">
        <div className="container mx-auto px-4 max-w-7xl">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold mb-3">How ANVESAH works</h2>
            <p className="text-muted-foreground max-w-xl mx-auto">
              Trips first. People second. Find the journey you want, then find who to take it with.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {howItWorks.map((step) => (
              <div key={step.step} className="text-center">
                <div className="inline-flex h-12 w-12 rounded-2xl gradient-brand items-center justify-center text-white font-bold text-lg mb-4">
                  {step.step}
                </div>
                <h3 className="font-semibold text-lg mb-2">{step.title}</h3>
                <p className="text-muted-foreground text-sm leading-relaxed">{step.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── AI SECTION ─────────────────────────────────────────────── */}
      <section className="py-20 container mx-auto px-4 max-w-7xl">
        <div className="rounded-3xl gradient-hero text-white p-10 md:p-14 text-center overflow-hidden relative">
          <div className="absolute inset-0 bg-[url('/grid.svg')] opacity-5 pointer-events-none" />

          <div className="relative">
            <div className="inline-flex items-center gap-2 bg-white/10 rounded-full px-4 py-1.5 text-sm mb-6">
              <Sparkles className="h-4 w-4" />
              AI Travel Assistant
            </div>

            <h2 className="text-3xl md:text-4xl font-bold mb-4">
              Not sure where to go?
              <br />
              Ask ANVESAH.
            </h2>

            <p className="text-white/70 max-w-lg mx-auto mb-8 text-lg">
              Describe your ideal trip — dates, budget, interests — and get personalized recommendations instantly.
            </p>

            <div className="glass rounded-xl max-w-lg mx-auto p-4 mb-6 text-left">
              <p className="text-sm text-white/50 mb-2">Try asking:</p>
              <p className="text-sm italic text-white/80">
                &quot;I have ₹40,000, 6 days and want mountains, food and adventure in December.&quot;
              </p>
            </div>

            <Button
              asChild
              size="lg"
              className="bg-white text-primary hover:bg-white/90 font-semibold"
            >
              <Link href="/ai">
                <Sparkles className="h-4 w-4 mr-2" />
                Ask ANVESAH
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* ─── TRUST SIGNALS ─────────────────────────────────────────── */}
      <section className="py-16 bg-muted/30">
        <div className="container mx-auto px-4 max-w-7xl">
          <div className="text-center mb-10">
            <h2 className="text-2xl font-bold mb-2">Travel with confidence</h2>
            <p className="text-muted-foreground text-sm">Every feature is designed around trust and safety.</p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {trustSignals.map(({ icon: Icon, label }) => (
              <div key={label} className="flex flex-col items-center gap-3 p-5 rounded-2xl bg-card border border-border">
                <div className="h-10 w-10 rounded-xl gradient-brand flex items-center justify-center">
                  <Icon className="h-5 w-5 text-white" />
                </div>
                <span className="text-sm font-medium text-center">{label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── FINAL CTA ──────────────────────────────────────────────── */}
      <section className="py-20 container mx-auto px-4 max-w-7xl text-center">
        <h2 className="text-3xl md:text-4xl font-bold mb-4 text-balance">
          Your next adventure starts here.
        </h2>
        <p className="text-muted-foreground max-w-md mx-auto mb-8">
          Join thousands of travelers discovering, connecting, and exploring together.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <Button asChild size="lg" className="gradient-brand text-white border-0">
            <Link href="/signup">Create an account</Link>
          </Button>
          <Button asChild variant="outline" size="lg">
            <Link href="/discover">Browse trips</Link>
          </Button>
        </div>
      </section>
    </div>
  );
}
