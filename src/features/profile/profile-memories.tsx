"use client";

import { useState, useRef, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ImageIcon, Plus, X, Play, Trash2, Loader2, Crown, Video } from "lucide-react";
import Link from "next/link";

const FREE_LIMIT = 5;

const CATEGORIES = [
  { value: "hotel", label: "Hotel / Stay" },
  { value: "food", label: "Food & Dining" },
  { value: "activity", label: "Activity / Adventure" },
  { value: "transport", label: "Getting There" },
  { value: "landscape", label: "Landscape / Nature" },
  { value: "people", label: "People & Group" },
  { value: "other", label: "Other" },
];

const CATEGORY_TAGS: Record<string, string[]> = {
  hotel: ["hotel", "accommodation", "room", "stay"],
  food: ["food", "restaurant", "dining", "meal", "local cuisine"],
  activity: ["activity", "adventure", "sport", "tour", "experience"],
  transport: ["transport", "travel", "flight", "train", "bus"],
  landscape: ["landscape", "nature", "view", "scenery", "beach", "mountain"],
  people: ["people", "group", "friends", "selfie"],
  other: [],
};

interface Memory {
  id: string;
  url: string;
  type: "IMAGE" | "VIDEO";
  caption: string | null;
  category: string | null;
  tags: string[];
  createdAt: string;
}

interface StagedFile {
  id: string;
  file: File;
  previewUrl: string;
  fileType: "IMAGE" | "VIDEO";
  caption: string;
  category: string;
  uploading: boolean;
  error?: string;
}

interface Props {
  userId: string;
  isOwnProfile: boolean;
  initialMemories: Memory[];
  isPro: boolean;
  imageCount: number;
}

export function ProfileMemories({ userId, isOwnProfile, initialMemories, isPro, imageCount: initialImageCount }: Props) {
  const [memories, setMemories] = useState<Memory[]>(initialMemories);
  const [staged, setStaged] = useState<StagedFile[]>([]);
  const [lightbox, setLightbox] = useState<Memory | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const imageCount = memories.filter((m) => m.type === "IMAGE").length;
  const atLimit = !isPro && imageCount >= FREE_LIMIT;
  // used to seed counter but kept in state for reactivity
  void initialImageCount;

  const handleFiles = useCallback((files: FileList) => {
    const newStaged: StagedFile[] = Array.from(files).map((file) => ({
      id: Math.random().toString(36).slice(2),
      file,
      previewUrl: URL.createObjectURL(file),
      fileType: file.type.startsWith("video/") ? "VIDEO" : "IMAGE",
      caption: "",
      category: "",
      uploading: false,
    }));
    setStaged((prev) => [...prev, ...newStaged]);
  }, []);

  const updateStaged = (id: string, patch: Partial<StagedFile>) => {
    setStaged((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  };

  const removeStaged = (id: string) => {
    setStaged((prev) => {
      const item = prev.find((s) => s.id === id);
      if (item) URL.revokeObjectURL(item.previewUrl);
      return prev.filter((s) => s.id !== id);
    });
  };

  const saveMemory = async (stagedId: string) => {
    const item = staged.find((s) => s.id === stagedId);
    if (!item) return;
    updateStaged(stagedId, { uploading: true, error: undefined });

    try {
      // Upload file
      const fd = new FormData();
      fd.append("file", item.file);
      const uploadRes = await fetch("/api/upload", { method: "POST", body: fd });
      if (!uploadRes.ok) {
        const err = await uploadRes.json() as { error?: string };
        updateStaged(stagedId, { uploading: false, error: err.error ?? "Upload failed" });
        return;
      }
      const { url, type } = await uploadRes.json() as { url: string; type: "IMAGE" | "VIDEO" };

      // Create memory record with metadata
      const tags = CATEGORY_TAGS[item.category] ?? [];
      const memRes = await fetch("/api/memories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url,
          type,
          caption: item.caption.trim() || null,
          category: item.category || null,
          tags,
        }),
      });

      if (!memRes.ok) {
        const err = await memRes.json() as { error?: string };
        updateStaged(stagedId, { uploading: false, error: err.error ?? "Failed to save" });
        return;
      }

      const memory = await memRes.json() as Memory;
      setMemories((prev) => [memory, ...prev]);
      removeStaged(stagedId);
    } catch {
      updateStaged(stagedId, { uploading: false, error: "Something went wrong" });
    }
  };

  const handleDelete = async (id: string) => {
    await fetch(`/api/memories?id=${id}`, { method: "DELETE" });
    setMemories((prev) => prev.filter((m) => m.id !== id));
    if (lightbox?.id === id) setLightbox(null);
  };

  return (
    <div className="mt-2">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <h2 className="text-lg font-semibold">Memories</h2>
          {isOwnProfile && (
            <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
              isPro
                ? "bg-amber-500/10 text-amber-600"
                : atLimit
                  ? "bg-destructive/10 text-destructive"
                  : "bg-muted text-muted-foreground"
            }`}>
              {isPro ? (
                <span className="flex items-center gap-1"><Crown className="h-3 w-3" />Unlimited</span>
              ) : (
                `${imageCount}/${FREE_LIMIT} photos`
              )}
            </span>
          )}
        </div>

        {isOwnProfile && (
          <div className="flex items-center gap-2">
            {!isPro && (
              <div className="hidden sm:flex items-center gap-1.5 text-xs text-muted-foreground">
                <Video className="h-3.5 w-3.5" />
                <span>Videos require Pro</span>
              </div>
            )}
            <Button
              size="sm"
              variant="outline"
              className="gap-1.5"
              disabled={atLimit}
              onClick={() => fileInputRef.current?.click()}
            >
              <Plus className="h-4 w-4" />
              Add
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              accept={isPro ? "image/*,video/*" : "image/*"}
              multiple
              className="hidden"
              onChange={(e) => e.target.files && handleFiles(e.target.files)}
            />
          </div>
        )}
      </div>

      {/* Upgrade prompt for free users at limit */}
      {isOwnProfile && atLimit && (
        <div className="flex items-center gap-3 rounded-xl border border-amber-500/30 bg-amber-500/5 px-4 py-3 mb-4">
          <Crown className="h-4 w-4 text-amber-500 flex-shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-amber-700">Photo limit reached</p>
            <p className="text-xs text-amber-600/80">
              Free plan is limited to {FREE_LIMIT} photos. Upgrade to Pro for unlimited photos and videos.
            </p>
          </div>
          <Button size="sm" className="flex-shrink-0 gradient-brand text-white border-0" asChild>
            <Link href="/settings/billing">Upgrade</Link>
          </Button>
        </div>
      )}

      {/* Staged uploads — metadata form */}
      {staged.length > 0 && (
        <div className="space-y-3 mb-5">
          {staged.map((item) => (
            <div key={item.id} className="flex gap-3 rounded-xl border border-border bg-card p-3">
              {/* Preview */}
              <div className="h-20 w-20 flex-shrink-0 rounded-lg overflow-hidden bg-muted">
                {item.fileType === "IMAGE" ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={item.previewUrl}
                    alt="Preview"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="h-full w-full flex items-center justify-center bg-black/60">
                    <Play className="h-7 w-7 text-white" />
                  </div>
                )}
              </div>

              {/* Metadata form */}
              <div className="flex-1 min-w-0 space-y-2">
                {item.error && (
                  <p className="text-xs text-destructive font-medium">{item.error}</p>
                )}
                <select
                  value={item.category}
                  onChange={(e) => updateStaged(item.id, { category: e.target.value })}
                  className="w-full h-8 rounded-md border border-input bg-background px-2 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                  disabled={item.uploading}
                >
                  <option value="">Select category…</option>
                  {CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value}>{c.label}</option>
                  ))}
                </select>
                <Input
                  placeholder="Caption (optional)"
                  value={item.caption}
                  onChange={(e) => updateStaged(item.id, { caption: e.target.value })}
                  className="h-8 text-xs"
                  disabled={item.uploading}
                />
              </div>

              {/* Actions */}
              <div className="flex flex-col gap-1.5 flex-shrink-0">
                <Button
                  size="sm"
                  className="h-8 text-xs gradient-brand text-white border-0"
                  disabled={item.uploading}
                  onClick={() => saveMemory(item.id)}
                >
                  {item.uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Save"}
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-8 text-xs text-muted-foreground"
                  disabled={item.uploading}
                  onClick={() => removeStaged(item.id)}
                >
                  Cancel
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Memory grid */}
      {memories.length === 0 && staged.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 border border-dashed border-border rounded-xl text-muted-foreground gap-2">
          <ImageIcon className="h-8 w-8" />
          <p className="text-sm">
            {isOwnProfile ? "Upload your travel memories" : "No memories shared yet"}
          </p>
          {isOwnProfile && !atLimit && (
            <Button size="sm" variant="outline" onClick={() => fileInputRef.current?.click()}>
              Upload photos{isPro ? " or videos" : ""}
            </Button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
          {memories.map((memory) => (
            <div
              key={memory.id}
              className="relative aspect-square rounded-lg overflow-hidden bg-muted cursor-pointer group"
              onClick={() => setLightbox(memory)}
            >
              {memory.type === "IMAGE" ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={memory.url}
                  alt={memory.caption ?? "Memory"}
                  className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-105"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-black/80">
                  <Play className="h-10 w-10 text-white" />
                </div>
              )}
              {memory.category && (
                <span className="absolute bottom-1.5 left-1.5 text-[10px] font-medium bg-black/60 text-white px-1.5 py-0.5 rounded capitalize">
                  {memory.category}
                </span>
              )}
              {isOwnProfile && (
                <button
                  className="absolute top-1.5 right-1.5 h-6 w-6 rounded-full bg-black/60 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                  onClick={(e) => { e.stopPropagation(); handleDelete(memory.id); }}
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Lightbox */}
      {lightbox && (
        <div
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4"
          onClick={() => setLightbox(null)}
        >
          <div className="relative max-w-3xl w-full" onClick={(e) => e.stopPropagation()}>
            <button
              className="absolute -top-10 right-0 text-white/70 hover:text-white"
              onClick={() => setLightbox(null)}
            >
              <X className="h-6 w-6" />
            </button>
            {lightbox.type === "IMAGE" ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={lightbox.url}
                alt={lightbox.caption ?? "Memory"}
                className="w-full rounded-xl max-h-[80vh] object-contain"
              />
            ) : (
              <video
                src={lightbox.url}
                controls
                autoPlay
                className="w-full rounded-xl max-h-[80vh]"
              />
            )}
            {(lightbox.caption || lightbox.category) && (
              <div className="flex items-center justify-center gap-2 mt-3">
                {lightbox.category && (
                  <span className="text-xs bg-white/10 text-white/70 px-2 py-0.5 rounded capitalize">
                    {lightbox.category}
                  </span>
                )}
                {lightbox.caption && (
                  <p className="text-white/80 text-sm">{lightbox.caption}</p>
                )}
              </div>
            )}
            {isOwnProfile && (
              <div className="flex justify-center mt-3">
                <Button
                  size="sm"
                  variant="destructive"
                  className="gap-1.5"
                  onClick={() => handleDelete(lightbox.id)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </Button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
