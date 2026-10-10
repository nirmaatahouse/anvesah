"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Camera, Loader2, Save, X } from "lucide-react";
import { cn, initials } from "@/lib/utils";

const TRAVEL_STYLES = ["Adventure", "Relaxed", "Cultural", "Photography", "Food", "Nature", "Backpacking", "Luxury", "Wildlife", "Spiritual"];
const INTERESTS = ["Photography", "Cooking", "Music", "Art", "History", "Architecture", "Wildlife", "Yoga", "Cycling", "Reading", "Sports", "Tech"];
const COMMON_LANGUAGES = ["English", "Hindi", "Tamil", "Telugu", "Kannada", "Malayalam", "Bengali", "Marathi", "Gujarati", "Punjabi", "French", "Spanish", "German", "Japanese", "Mandarin", "Arabic"];
const PACE_OPTIONS = [
  { value: "slow", label: "Slow & easy", desc: "Few activities, lots of downtime" },
  { value: "moderate", label: "Moderate", desc: "Balanced mix of activities and rest" },
  { value: "fast", label: "Fast-paced", desc: "Pack in as much as possible" },
];
const ACCOMMODATION_OPTIONS = ["Hotel", "Hostel", "Airbnb", "Guesthouse", "Resort", "Camping", "Homestay"];
const TRANSPORT_OPTIONS = ["Flight", "Train", "Road trip", "Bus", "Cruise", "Multiple modes"];

interface UserProfile {
  id: string;
  name: string | null;
  username: string | null;
  image: string | null;
  bio: string | null;
  location: string | null;
  age: number | null;
  languages: string[];
  travelStyles: string[];
  interests: string[];
  budgetMin: number | null;
  budgetMax: number | null;
  pacePreference: string | null;
  accommodationPreference: string | null;
  transportPreference: string | null;
  showAge: boolean;
  showLocation: boolean;
}

export function EditProfileForm({ user }: { user: UserProfile }) {
  const router = useRouter();
  const avatarInputRef = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState({
    name: user.name ?? "",
    username: user.username ?? "",
    image: user.image ?? "",
    bio: user.bio ?? "",
    location: user.location ?? "",
    age: user.age != null ? String(user.age) : "",
    languages: user.languages,
    travelStyles: user.travelStyles,
    interests: user.interests,
    budgetMin: user.budgetMin != null ? String(user.budgetMin) : "",
    budgetMax: user.budgetMax != null ? String(user.budgetMax) : "",
    pacePreference: user.pacePreference ?? "",
    accommodationPreference: user.accommodationPreference ?? "",
    transportPreference: user.transportPreference ?? "",
    showAge: user.showAge,
    showLocation: user.showLocation,
  });

  const [avatarUploading, setAvatarUploading] = useState(false);
  const [langInput, setLangInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const set = <K extends keyof typeof form>(key: K, value: typeof form[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const toggle = (key: "travelStyles" | "interests" | "languages", val: string) =>
    setForm((f) => ({
      ...f,
      [key]: f[key].includes(val) ? f[key].filter((v) => v !== val) : [...f[key], val],
    }));

  const addLanguage = (lang: string) => {
    const trimmed = lang.trim();
    if (!trimmed || form.languages.includes(trimmed)) return;
    setForm((f) => ({ ...f, languages: [...f.languages, trimmed] }));
    setLangInput("");
  };

  const handleAvatarUpload = async (file: File) => {
    setAvatarUploading(true);
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/upload/avatar", { method: "POST", body: fd });
    const data = await res.json() as { url?: string; error?: string };
    if (data.url) set("image", data.url);
    else setError(data.error ?? "Upload failed");
    setAvatarUploading(false);
  };

  const handleSave = async () => {
    if (!form.name.trim()) { setError("Name is required."); return; }
    setLoading(true);
    setError(null);

    const res = await fetch("/api/user/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: form.name,
        username: form.username,
        image: form.image || null,
        bio: form.bio,
        location: form.location,
        age: form.age ? Number(form.age) : null,
        languages: form.languages,
        travelStyles: form.travelStyles,
        interests: form.interests,
        budgetMin: form.budgetMin ? Number(form.budgetMin) : null,
        budgetMax: form.budgetMax ? Number(form.budgetMax) : null,
        pacePreference: form.pacePreference || null,
        accommodationPreference: form.accommodationPreference || null,
        transportPreference: form.transportPreference || null,
        showAge: form.showAge,
        showLocation: form.showLocation,
      }),
    });

    const data = await res.json() as { success?: boolean; error?: string };
    if (data.success) {
      const slug = form.username.trim() || user.username || user.id;
      router.replace(`/profile/${slug}`);
    } else {
      setError(data.error ?? "Failed to save changes");
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 pb-8">

      {/* Avatar + basics */}
      <section className="bg-card border border-border rounded-2xl p-6 space-y-4">
        <h2 className="font-semibold">Basic info</h2>

        {/* Avatar upload */}
        <div className="flex items-center gap-5">
          <div className="relative group flex-shrink-0">
            <Avatar className="h-20 w-20">
              <AvatarImage src={form.image || undefined} />
              <AvatarFallback className="gradient-brand text-white text-2xl">
                {initials(form.name || "?")}
              </AvatarFallback>
            </Avatar>
            <button
              type="button"
              onClick={() => avatarInputRef.current?.click()}
              disabled={avatarUploading}
              className="absolute inset-0 rounded-full bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
            >
              {avatarUploading
                ? <Loader2 className="h-5 w-5 text-white animate-spin" />
                : <Camera className="h-5 w-5 text-white" />
              }
            </button>
            <input
              ref={avatarInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleAvatarUpload(file);
                e.target.value = "";
              }}
            />
          </div>
          <div>
            <p className="text-sm font-medium">Profile photo</p>
            <p className="text-xs text-muted-foreground mt-0.5">JPEG, PNG or WebP · max 5 MB</p>
            {form.image && (
              <button
                type="button"
                onClick={() => set("image", "")}
                className="text-xs text-destructive hover:underline mt-1"
              >
                Remove photo
              </button>
            )}
          </div>
        </div>

        <Separator />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <Label htmlFor="name">Display name *</Label>
            <Input id="name" value={form.name} onChange={(e) => set("name", e.target.value)} className="mt-1.5" maxLength={60} />
          </div>

          <div>
            <Label htmlFor="username">Username</Label>
            <div className="relative mt-1.5">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">@</span>
              <Input
                id="username"
                value={form.username}
                onChange={(e) => set("username", e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ""))}
                className="pl-7"
                maxLength={30}
                placeholder="yourhandle"
              />
            </div>
          </div>

          <div>
            <Label htmlFor="location">Location</Label>
            <Input id="location" value={form.location} onChange={(e) => set("location", e.target.value)} className="mt-1.5" maxLength={80} placeholder="e.g. Mumbai, India" />
          </div>
        </div>

        <div>
          <Label htmlFor="bio">Bio</Label>
          <Textarea
            id="bio"
            value={form.bio}
            onChange={(e) => set("bio", e.target.value)}
            className="mt-1.5 min-h-[90px]"
            maxLength={300}
            placeholder="Tell other travelers a bit about yourself"
          />
          <p className="text-xs text-muted-foreground mt-1">{form.bio.length}/300</p>
        </div>

        <div className="flex items-center gap-4">
          <div className="w-28">
            <Label htmlFor="age">Age</Label>
            <Input
              id="age"
              type="number"
              min={18}
              max={100}
              value={form.age}
              onChange={(e) => set("age", e.target.value)}
              className="mt-1.5"
              placeholder="e.g. 27"
            />
          </div>
          <div className="flex items-center gap-2 mt-5">
            <Switch
              id="showAge"
              checked={form.showAge}
              onCheckedChange={(v) => set("showAge", v)}
            />
            <Label htmlFor="showAge" className="text-sm text-muted-foreground cursor-pointer">Show age on profile</Label>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Switch
            id="showLocation"
            checked={form.showLocation}
            onCheckedChange={(v) => set("showLocation", v)}
          />
          <Label htmlFor="showLocation" className="text-sm text-muted-foreground cursor-pointer">Show location on profile</Label>
        </div>
      </section>

      {/* Travel style + interests */}
      <section className="bg-card border border-border rounded-2xl p-6 space-y-5">
        <h2 className="font-semibold">Travel style & interests</h2>

        <div>
          <h3 className="text-sm font-medium mb-2.5">Travel style</h3>
          <div className="flex flex-wrap gap-2">
            {TRAVEL_STYLES.map((s) => (
              <button key={s} type="button" onClick={() => toggle("travelStyles", s)}
                className={cn("px-3 py-1.5 rounded-full text-sm border transition-all",
                  form.travelStyles.includes(s)
                    ? "gradient-brand text-white border-transparent"
                    : "border-border hover:border-primary/50 hover:bg-accent/30"
                )}>
                {s}
              </button>
            ))}
          </div>
        </div>

        <Separator />

        <div>
          <h3 className="text-sm font-medium mb-2.5">Other interests</h3>
          <div className="flex flex-wrap gap-2">
            {INTERESTS.map((s) => (
              <button key={s} type="button" onClick={() => toggle("interests", s)}
                className={cn("px-3 py-1.5 rounded-full text-sm border transition-all",
                  form.interests.includes(s)
                    ? "bg-secondary text-secondary-foreground border-transparent"
                    : "border-border hover:border-primary/50 hover:bg-accent/30"
                )}>
                {s}
              </button>
            ))}
          </div>
        </div>

        <Separator />

        <div>
          <h3 className="text-sm font-medium mb-2.5">Languages spoken</h3>
          {form.languages.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-3">
              {form.languages.map((lang) => (
                <span key={lang} className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-secondary text-secondary-foreground text-sm">
                  {lang}
                  <button type="button" onClick={() => toggle("languages", lang)} className="hover:text-destructive ml-0.5">
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            {COMMON_LANGUAGES.filter((l) => !form.languages.includes(l)).map((lang) => (
              <button key={lang} type="button" onClick={() => addLanguage(lang)}
                className="px-3 py-1.5 rounded-full text-sm border border-border hover:border-primary/50 hover:bg-accent/30 transition-all">
                + {lang}
              </button>
            ))}
          </div>
          <div className="flex gap-2 mt-3">
            <Input placeholder="Other language" value={langInput} onChange={(e) => setLangInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addLanguage(langInput); } }}
              className="max-w-[200px]" />
            <Button type="button" variant="outline" size="sm" onClick={() => addLanguage(langInput)}>Add</Button>
          </div>
        </div>
      </section>

      {/* Trip preferences */}
      <section className="bg-card border border-border rounded-2xl p-6 space-y-5">
        <h2 className="font-semibold">Trip preferences</h2>

        <div>
          <h3 className="text-sm font-medium mb-1">Budget per trip (₹)</h3>
          <p className="text-xs text-muted-foreground mb-2.5">Helps match you with trips in your range</p>
          <div className="grid grid-cols-2 gap-4 max-w-xs">
            <div>
              <Label htmlFor="budgetMin" className="text-xs text-muted-foreground">Minimum</Label>
              <Input id="budgetMin" type="number" min={0} value={form.budgetMin} onChange={(e) => set("budgetMin", e.target.value)} className="mt-1" placeholder="e.g. 15000" />
            </div>
            <div>
              <Label htmlFor="budgetMax" className="text-xs text-muted-foreground">Maximum</Label>
              <Input id="budgetMax" type="number" min={0} value={form.budgetMax} onChange={(e) => set("budgetMax", e.target.value)} className="mt-1" placeholder="e.g. 50000" />
            </div>
          </div>
        </div>

        <Separator />

        <div>
          <h3 className="text-sm font-medium mb-2.5">Travel pace</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {PACE_OPTIONS.map((opt) => (
              <button key={opt.value} type="button" onClick={() => set("pacePreference", form.pacePreference === opt.value ? "" : opt.value)}
                className={cn("text-left p-3 rounded-xl border transition-all",
                  form.pacePreference === opt.value
                    ? "border-primary bg-primary/5"
                    : "border-border hover:border-primary/40 hover:bg-accent/20"
                )}>
                <p className="text-sm font-medium">{opt.label}</p>
                <p className="text-xs text-muted-foreground mt-0.5">{opt.desc}</p>
              </button>
            ))}
          </div>
        </div>

        <Separator />

        <div>
          <h3 className="text-sm font-medium mb-2.5">Preferred accommodation</h3>
          <div className="flex flex-wrap gap-2">
            {ACCOMMODATION_OPTIONS.map((opt) => (
              <button key={opt} type="button" onClick={() => set("accommodationPreference", form.accommodationPreference === opt ? "" : opt)}
                className={cn("px-3 py-1.5 rounded-full text-sm border transition-all",
                  form.accommodationPreference === opt
                    ? "gradient-brand text-white border-transparent"
                    : "border-border hover:border-primary/50 hover:bg-accent/30"
                )}>
                {opt}
              </button>
            ))}
          </div>
        </div>

        <Separator />

        <div>
          <h3 className="text-sm font-medium mb-2.5">Preferred transport</h3>
          <div className="flex flex-wrap gap-2">
            {TRANSPORT_OPTIONS.map((opt) => (
              <button key={opt} type="button" onClick={() => set("transportPreference", form.transportPreference === opt ? "" : opt)}
                className={cn("px-3 py-1.5 rounded-full text-sm border transition-all",
                  form.transportPreference === opt
                    ? "gradient-brand text-white border-transparent"
                    : "border-border hover:border-primary/50 hover:bg-accent/30"
                )}>
                {opt}
              </button>
            ))}
          </div>
        </div>
      </section>

      {error && (
        <p className="text-sm text-destructive bg-destructive/10 px-4 py-3 rounded-lg">{error}</p>
      )}

      <div className="flex items-center justify-between">
        <Button variant="outline" onClick={() => router.back()} disabled={loading}>Cancel</Button>
        <Button onClick={handleSave} disabled={loading || avatarUploading} className="gradient-brand text-white border-0">
          {loading
            ? <><Loader2 className="h-4 w-4 mr-1.5 animate-spin" />Saving…</>
            : <><Save className="h-4 w-4 mr-1.5" />Save changes</>
          }
        </Button>
      </div>
    </div>
  );
}
