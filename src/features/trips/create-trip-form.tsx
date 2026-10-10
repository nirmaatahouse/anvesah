"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { ArrowRight, ArrowLeft, CheckCircle, ImagePlus, Loader2, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { DestinationAutocomplete } from "@/features/trips/destination-autocomplete";

const TRAVEL_STYLES = ["Adventure", "Relaxed", "Cultural", "Photography", "Food", "Nature", "Backpacking", "Luxury", "Wildlife", "Spiritual"];
const ACTIVITIES = ["Trekking", "Hiking", "Beach", "Sightseeing", "Food", "Photography", "Camping", "Rafting", "Cycling", "Yoga", "Scuba diving", "Paragliding"];

const STEPS = [
  { label: "Basics", description: "Trip name and destination" },
  { label: "Details", description: "Dates and budget" },
  { label: "Interests", description: "Style and activities" },
  { label: "Settings", description: "Capacity and approval" },
];

interface FormData {
  title: string;
  destination: string;
  description: string;
  startDate: string;
  endDate: string;
  duration: string;
  priceMin: string;
  priceMax: string;
  capacity: string;
  travelStyles: string[];
  activities: string[];
  requiresApproval: boolean;
  coverImage: string;
}

const EMPTY: FormData = {
  title: "",
  destination: "",
  description: "",
  startDate: "",
  endDate: "",
  duration: "",
  priceMin: "",
  priceMax: "",
  capacity: "10",
  travelStyles: [],
  activities: [],
  requiresApproval: false,
  coverImage: "",
};

export function CreateTripForm({ userId }: { userId: string }) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<FormData>(EMPTY);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [coverUploading, setCoverUploading] = useState(false);
  const coverInputRef = useRef<HTMLInputElement>(null);

  const handleCoverUpload = async (file: File) => {
    setCoverUploading(true);
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/upload/trip-cover", { method: "POST", body: fd });
    const data = await res.json() as { url?: string; error?: string };
    if (data.url) set("coverImage", data.url);
    else setError(data.error ?? "Upload failed");
    setCoverUploading(false);
  };

  const set = (key: keyof FormData, value: string | boolean | string[]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const setDate = (key: "startDate" | "endDate", value: string) => {
    setForm((f) => {
      const updated = { ...f, [key]: value };
      const start = key === "startDate" ? value : f.startDate;
      const end = key === "endDate" ? value : f.endDate;
      if (start && end) {
        const days = Math.round((new Date(end).getTime() - new Date(start).getTime()) / 86400000) + 1;
        if (days > 0) updated.duration = String(days);
      }
      return updated;
    });
  };

  const toggleList = (key: "travelStyles" | "activities", val: string) => {
    setForm((f) => {
      const current = f[key];
      return {
        ...f,
        [key]: current.includes(val) ? current.filter((v) => v !== val) : [...current, val],
      };
    });
  };

  const canNext = () => {
    if (step === 0) return form.title.trim() && form.destination.trim() && form.description.trim().length >= 20;
    if (step === 1) return true;
    if (step === 2) return form.travelStyles.length > 0;
    return true;
  };

  const handleSubmit = async () => {
    setLoading(true);
    setError(null);

    const res = await fetch("/api/trips", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        userId,
        duration: form.duration ? Number(form.duration) : undefined,
        priceMin: form.priceMin ? Number(form.priceMin) : undefined,
        priceMax: form.priceMax ? Number(form.priceMax) : undefined,
        capacity: Number(form.capacity) || 10,
        startDate: form.startDate || undefined,
        endDate: form.endDate || undefined,
        coverImage: form.coverImage || undefined,
      }),
    });

    const data = await res.json() as { success: boolean; tripId?: string; error?: string };

    if (data.success && data.tripId) {
      router.replace(`/trips/${data.tripId}`);
    } else {
      setError(data.error ?? "Failed to create trip");
      setLoading(false);
    }
  };

  return (
    <div>
      {/* Step indicator */}
      <div className="flex items-center gap-0 mb-8 overflow-x-auto pb-2">
        {STEPS.map((s, i) => (
          <div key={i} className="flex items-center">
            <button
              onClick={() => i < step && setStep(i)}
              className={cn(
                "flex flex-col items-center gap-1 px-3 min-w-[80px]",
                i <= step ? "cursor-pointer" : "cursor-default opacity-50"
              )}
            >
              <div className={cn(
                "h-8 w-8 rounded-full flex items-center justify-center text-sm font-semibold transition-all",
                i < step ? "gradient-brand text-white" :
                i === step ? "bg-primary text-primary-foreground" :
                "bg-muted text-muted-foreground"
              )}>
                {i < step ? <CheckCircle className="h-4 w-4" /> : i + 1}
              </div>
              <span className="text-xs font-medium whitespace-nowrap">{s.label}</span>
            </button>
            {i < STEPS.length - 1 && (
              <div className={cn(
                "h-px flex-1 w-8 mx-1 transition-colors",
                i < step ? "bg-primary" : "bg-border"
              )} />
            )}
          </div>
        ))}
      </div>

      {/* Form */}
      <div className="bg-card border border-border rounded-2xl p-6">
        <h2 className="font-semibold text-lg mb-1">{STEPS[step].label}</h2>
        <p className="text-sm text-muted-foreground mb-6">{STEPS[step].description}</p>

        {step === 0 && (
          <div className="space-y-4">
            <div>
              <Label htmlFor="title">Trip title *</Label>
              <Input
                id="title"
                placeholder="e.g. Vietnam Explorer – 7 Days in Southeast Asia"
                value={form.title}
                onChange={(e) => set("title", e.target.value)}
                className="mt-1.5"
                maxLength={120}
              />
            </div>
            <div>
              <Label htmlFor="destination">Destination *</Label>
              <div className="mt-1.5">
                <DestinationAutocomplete
                  value={form.destination}
                  onChange={(val) => set("destination", val)}
                />
              </div>
            </div>
            <div>
              <Label htmlFor="description">Description *</Label>
              <Textarea
                id="description"
                placeholder="Describe the trip vibe, highlights, and a rough itinerary. e.g. Day 1: arrive in Hanoi, Day 2-3: Ha Long Bay cruise, Day 4: street food tour…"
                value={form.description}
                onChange={(e) => set("description", e.target.value)}
                className="mt-1.5 min-h-[120px]"
                maxLength={1000}
              />
              <p className="text-xs text-muted-foreground mt-1">
                {form.description.length}/1000 · min 20 characters
              </p>
            </div>

            <div>
              <Label>Cover image (optional)</Label>
              <input
                ref={coverInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleCoverUpload(file);
                  e.target.value = "";
                }}
              />
              {form.coverImage ? (
                <div className="relative mt-1.5 w-full h-40 rounded-xl overflow-hidden border border-border group">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={form.coverImage}
                    alt="Cover"
                    className="w-full h-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => set("coverImage", "")}
                    className="absolute top-2 right-2 h-7 w-7 rounded-full bg-black/60 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => coverInputRef.current?.click()}
                  disabled={coverUploading}
                  className="mt-1.5 w-full flex flex-col items-center justify-center gap-2 border border-dashed border-border rounded-xl h-24 text-muted-foreground hover:border-primary/50 hover:text-primary hover:bg-accent/20 transition-all disabled:opacity-50"
                >
                  {coverUploading ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : (
                    <ImagePlus className="h-5 w-5" />
                  )}
                  <span className="text-sm">{coverUploading ? "Uploading…" : "Click to upload a cover photo"}</span>
                  <span className="text-xs">JPEG, PNG or WebP · max 8 MB</span>
                </button>
              )}
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="startDate">Start date</Label>
                <Input
                  id="startDate"
                  type="date"
                  value={form.startDate}
                  onChange={(e) => setDate("startDate", e.target.value)}
                  className="mt-1.5"
                />
              </div>
              <div>
                <Label htmlFor="endDate">End date</Label>
                <Input
                  id="endDate"
                  type="date"
                  value={form.endDate}
                  onChange={(e) => setDate("endDate", e.target.value)}
                  className="mt-1.5"
                />
              </div>
            </div>
            <div>
              <Label htmlFor="duration">Duration (days)</Label>
              <Input
                id="duration"
                type="number"
                min={1}
                max={365}
                placeholder="e.g. 7"
                value={form.duration}
                onChange={(e) => set("duration", e.target.value)}
                className="mt-1.5 w-32"
              />
              <p className="text-xs text-muted-foreground mt-1">
                {form.startDate && form.endDate ? "Auto-calculated from dates. You can adjust." : "Auto-fills when you set both dates."}
              </p>
            </div>
            <Separator />
            <div>
              <h3 className="text-sm font-medium mb-3">Budget per person (₹)</h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="priceMin" className="text-xs text-muted-foreground">Minimum</Label>
                  <Input
                    id="priceMin"
                    type="number"
                    min={0}
                    placeholder="e.g. 25000"
                    value={form.priceMin}
                    onChange={(e) => set("priceMin", e.target.value)}
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label htmlFor="priceMax" className="text-xs text-muted-foreground">Maximum</Label>
                  <Input
                    id="priceMax"
                    type="number"
                    min={0}
                    placeholder="e.g. 40000"
                    value={form.priceMax}
                    onChange={(e) => set("priceMax", e.target.value)}
                    className="mt-1"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-6">
            <div>
              <h3 className="text-sm font-medium mb-3">Travel style * (select at least one)</h3>
              <div className="flex flex-wrap gap-2">
                {TRAVEL_STYLES.map((s) => {
                  const selected = form.travelStyles.includes(s);
                  return (
                    <button
                      key={s}
                      onClick={() => toggleList("travelStyles", s)}
                      className={cn(
                        "px-3 py-1.5 rounded-full text-sm border transition-all",
                        selected
                          ? "gradient-brand text-white border-transparent"
                          : "border-border hover:border-primary/50 hover:bg-accent/30"
                      )}
                    >
                      {s}
                    </button>
                  );
                })}
              </div>
            </div>
            <Separator />
            <div>
              <h3 className="text-sm font-medium mb-3">Activities (optional)</h3>
              <div className="flex flex-wrap gap-2">
                {ACTIVITIES.map((a) => {
                  const selected = form.activities.includes(a);
                  return (
                    <button
                      key={a}
                      onClick={() => toggleList("activities", a)}
                      className={cn(
                        "px-3 py-1.5 rounded-full text-sm border transition-all",
                        selected
                          ? "bg-secondary text-secondary-foreground border-transparent"
                          : "border-border hover:border-primary/50 hover:bg-accent/30"
                      )}
                    >
                      {a}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-5">
            <div>
              <Label>Group size (max travelers)</Label>
              <div className="mt-1.5 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => set("capacity", String(Math.max(2, Number(form.capacity) - 1)))}
                  disabled={Number(form.capacity) <= 2}
                  className="h-8 w-8 rounded-lg border border-input flex items-center justify-center text-lg font-medium hover:bg-accent/50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  −
                </button>
                <span className="w-10 text-center tabular-nums font-medium">{form.capacity}</span>
                <button
                  type="button"
                  onClick={() => set("capacity", String(Math.min(100, Number(form.capacity) + 1)))}
                  disabled={Number(form.capacity) >= 100}
                  className="h-8 w-8 rounded-lg border border-input flex items-center justify-center text-lg font-medium hover:bg-accent/50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  +
                </button>
              </div>
              <p className="text-xs text-muted-foreground mt-1">Recommended: 4–12 people · min 2 · max 100</p>
            </div>
            <Separator />
            <div className="flex items-start gap-3">
              <Checkbox
                id="approval"
                checked={form.requiresApproval}
                onCheckedChange={(v) => set("requiresApproval", v === true)}
                className="mt-0.5"
              />
              <div>
                <Label htmlFor="approval" className="cursor-pointer">Require approval to join</Label>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Travelers must send a request and wait for your approval before joining.
                </p>
              </div>
            </div>

            <Separator />

            {/* Summary */}
            <div className="bg-muted/40 rounded-xl p-4 space-y-2">
              <h3 className="text-sm font-semibold">Summary</h3>
              <p className="text-sm"><span className="text-muted-foreground">Trip:</span> {form.title || "—"}</p>
              <p className="text-sm"><span className="text-muted-foreground">Destination:</span> {form.destination || "—"}</p>
              {(form.priceMin || form.priceMax) && (
                <p className="text-sm">
                  <span className="text-muted-foreground">Budget:</span>{" "}
                  ₹{form.priceMin || "0"} – ₹{form.priceMax || "any"}
                </p>
              )}
              {form.travelStyles.length > 0 && (
                <div className="flex flex-wrap gap-1 mt-1">
                  {form.travelStyles.map((s) => (
                    <Badge key={s} variant="secondary" className="text-xs">{s}</Badge>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {error && (
          <p className="mt-4 text-sm text-destructive bg-destructive/10 px-4 py-2 rounded-lg">
            {error}
          </p>
        )}
      </div>

      {/* Navigation */}
      <div className="flex justify-between mt-6">
        <Button
          variant="outline"
          onClick={() => setStep((s) => s - 1)}
          disabled={step === 0}
        >
          <ArrowLeft className="h-4 w-4 mr-1.5" />
          Back
        </Button>

        {step < STEPS.length - 1 ? (
          <Button
            onClick={() => setStep((s) => s + 1)}
            disabled={!canNext()}
            className="gradient-brand text-white border-0"
          >
            Next
            <ArrowRight className="h-4 w-4 ml-1.5" />
          </Button>
        ) : (
          <Button
            onClick={handleSubmit}
            disabled={loading || !canNext()}
            className="gradient-brand text-white border-0"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />
                Creating…
              </>
            ) : (
              <>
                <CheckCircle className="h-4 w-4 mr-1.5" />
                Create Trip
              </>
            )}
          </Button>
        )}
      </div>
    </div>
  );
}
