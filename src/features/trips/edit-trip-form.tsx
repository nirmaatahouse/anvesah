"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Separator } from "@/components/ui/separator";
import { ImagePlus, Loader2, Save, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { DestinationAutocomplete } from "@/features/trips/destination-autocomplete";

const TRAVEL_STYLES = ["Adventure", "Relaxed", "Cultural", "Photography", "Food", "Nature", "Backpacking", "Luxury", "Wildlife", "Spiritual"];
const ACTIVITIES = ["Trekking", "Hiking", "Beach", "Sightseeing", "Food", "Photography", "Camping", "Rafting", "Cycling", "Yoga", "Scuba diving", "Paragliding"];

interface TripData {
  id: string;
  title: string;
  destination: string;
  description: string;
  startDate: string | null;
  endDate: string | null;
  duration: number | null;
  priceMin: number | null;
  priceMax: number | null;
  capacity: number;
  travelStyles: string[];
  activities: string[];
  requiresApproval: boolean;
  coverImage: string | null;
}

export function EditTripForm({ trip }: { trip: TripData }) {
  const router = useRouter();
  const [form, setForm] = useState({
    title: trip.title,
    destination: trip.destination,
    description: trip.description,
    startDate: trip.startDate ?? "",
    endDate: trip.endDate ?? "",
    duration: trip.duration != null ? String(trip.duration) : "",
    priceMin: trip.priceMin != null ? String(trip.priceMin) : "",
    priceMax: trip.priceMax != null ? String(trip.priceMax) : "",
    capacity: String(trip.capacity),
    travelStyles: trip.travelStyles,
    activities: trip.activities,
    requiresApproval: trip.requiresApproval,
    coverImage: trip.coverImage ?? "",
  });
  const [loading, setLoading] = useState(false);
  const [coverUploading, setCoverUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);

  const set = (key: keyof typeof form, value: string | boolean | string[]) =>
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
    setForm((f) => ({
      ...f,
      [key]: f[key].includes(val) ? f[key].filter((v) => v !== val) : [...f[key], val],
    }));
  };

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

  const handleSave = async () => {
    if (!form.title.trim() || !form.destination.trim() || form.description.trim().length < 20) {
      setError("Title, destination, and a description of at least 20 characters are required.");
      return;
    }
    if (form.travelStyles.length === 0) {
      setError("Please select at least one travel style.");
      return;
    }
    setLoading(true);
    setError(null);

    const res = await fetch(`/api/trips/${trip.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: form.title.trim(),
        destination: form.destination.trim(),
        description: form.description.trim(),
        startDate: form.startDate || null,
        endDate: form.endDate || null,
        duration: form.duration ? Number(form.duration) : null,
        priceMin: form.priceMin ? Number(form.priceMin) : null,
        priceMax: form.priceMax ? Number(form.priceMax) : null,
        capacity: Number(form.capacity) || 10,
        travelStyles: form.travelStyles,
        activities: form.activities,
        requiresApproval: form.requiresApproval,
        coverImage: form.coverImage || null,
      }),
    });

    const data = await res.json() as { success: boolean; tripId?: string; error?: string };
    if (data.success) {
      router.replace(`/trips/${trip.id}`);
    } else {
      setError(data.error ?? "Failed to save changes");
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Basics */}
      <section className="bg-card border border-border rounded-2xl p-6 space-y-4">
        <h2 className="font-semibold">Basics</h2>

        <div>
          <Label htmlFor="title">Trip title *</Label>
          <Input
            id="title"
            value={form.title}
            onChange={(e) => set("title", e.target.value)}
            className="mt-1.5"
            maxLength={120}
          />
        </div>

        <div>
          <Label>Destination *</Label>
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
            value={form.description}
            onChange={(e) => set("description", e.target.value)}
            className="mt-1.5 min-h-[120px]"
            maxLength={1000}
          />
          <p className="text-xs text-muted-foreground mt-1">{form.description.length}/1000 · min 20 characters</p>
        </div>

        {/* Cover image */}
        <div>
          <Label>Cover image</Label>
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
              <img src={form.coverImage} alt="Cover" className="w-full h-full object-cover" />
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
              {coverUploading ? <Loader2 className="h-5 w-5 animate-spin" /> : <ImagePlus className="h-5 w-5" />}
              <span className="text-sm">{coverUploading ? "Uploading…" : "Click to upload a cover photo"}</span>
              <span className="text-xs">JPEG, PNG or WebP · max 8 MB</span>
            </button>
          )}
        </div>
      </section>

      {/* Dates & budget */}
      <section className="bg-card border border-border rounded-2xl p-6 space-y-4">
        <h2 className="font-semibold">Dates & budget</h2>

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
            value={form.duration}
            onChange={(e) => set("duration", e.target.value)}
            className="mt-1.5 w-32"
          />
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
                value={form.priceMax}
                onChange={(e) => set("priceMax", e.target.value)}
                className="mt-1"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Interests */}
      <section className="bg-card border border-border rounded-2xl p-6 space-y-6">
        <h2 className="font-semibold">Interests</h2>

        <div>
          <h3 className="text-sm font-medium mb-3">Travel style * (select at least one)</h3>
          <div className="flex flex-wrap gap-2">
            {TRAVEL_STYLES.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => toggleList("travelStyles", s)}
                className={cn(
                  "px-3 py-1.5 rounded-full text-sm border transition-all",
                  form.travelStyles.includes(s)
                    ? "gradient-brand text-white border-transparent"
                    : "border-border hover:border-primary/50 hover:bg-accent/30"
                )}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        <Separator />

        <div>
          <h3 className="text-sm font-medium mb-3">Activities (optional)</h3>
          <div className="flex flex-wrap gap-2">
            {ACTIVITIES.map((a) => (
              <button
                key={a}
                type="button"
                onClick={() => toggleList("activities", a)}
                className={cn(
                  "px-3 py-1.5 rounded-full text-sm border transition-all",
                  form.activities.includes(a)
                    ? "bg-secondary text-secondary-foreground border-transparent"
                    : "border-border hover:border-primary/50 hover:bg-accent/30"
                )}
              >
                {a}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Settings */}
      <section className="bg-card border border-border rounded-2xl p-6 space-y-4">
        <h2 className="font-semibold">Settings</h2>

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
              Travelers must request your approval before joining.
            </p>
          </div>
        </div>
      </section>

      {error && (
        <p className="text-sm text-destructive bg-destructive/10 px-4 py-3 rounded-lg">{error}</p>
      )}

      <div className="flex items-center justify-between pb-8">
        <Button variant="outline" onClick={() => router.back()} disabled={loading}>
          Cancel
        </Button>
        <Button
          onClick={handleSave}
          disabled={loading || coverUploading}
          className="gradient-brand text-white border-0"
        >
          {loading ? (
            <><Loader2 className="h-4 w-4 mr-1.5 animate-spin" />Saving…</>
          ) : (
            <><Save className="h-4 w-4 mr-1.5" />Save changes</>
          )}
        </Button>
      </div>
    </div>
  );
}
