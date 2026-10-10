"use client";

import { useState, useRef, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { ImageIcon, Plus, X, Play, Trash2, Loader2 } from "lucide-react";

interface Memory {
  id: string;
  url: string;
  type: "IMAGE" | "VIDEO";
  caption: string | null;
  createdAt: string;
}

interface Props {
  userId: string;
  isOwnProfile: boolean;
  initialMemories: Memory[];
}

export function ProfileMemories({ userId, isOwnProfile, initialMemories }: Props) {
  const [memories, setMemories] = useState<Memory[]>(initialMemories);
  const [uploading, setUploading] = useState(false);
  const [lightbox, setLightbox] = useState<Memory | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFiles = useCallback(async (files: FileList) => {
    setUploading(true);
    try {
      for (const file of Array.from(files)) {
        const fd = new FormData();
        fd.append("file", file);

        const uploadRes = await fetch("/api/upload", { method: "POST", body: fd });
        if (!uploadRes.ok) continue;
        const { url, type } = await uploadRes.json() as { url: string; type: "IMAGE" | "VIDEO" };

        const memRes = await fetch("/api/memories", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ url, type }),
        });
        if (!memRes.ok) continue;
        const memory = await memRes.json() as Memory;
        setMemories((prev) => [memory, ...prev]);
      }
    } finally {
      setUploading(false);
    }
  }, []);

  const handleDelete = async (id: string) => {
    await fetch(`/api/memories?id=${id}`, { method: "DELETE" });
    setMemories((prev) => prev.filter((m) => m.id !== id));
    if (lightbox?.id === id) setLightbox(null);
  };

  return (
    <div className="mt-8">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold">Memories</h2>
        {isOwnProfile && (
          <>
            <Button
              size="sm"
              variant="outline"
              className="gap-1.5"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
            >
              {uploading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Plus className="h-4 w-4" />
              )}
              Add
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,video/*"
              multiple
              className="hidden"
              onChange={(e) => e.target.files && handleFiles(e.target.files)}
            />
          </>
        )}
      </div>

      {memories.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 border border-dashed border-border rounded-xl text-muted-foreground gap-2">
          <ImageIcon className="h-8 w-8" />
          <p className="text-sm">
            {isOwnProfile ? "Upload your travel memories" : "No memories shared yet"}
          </p>
          {isOwnProfile && (
            <Button size="sm" variant="outline" onClick={() => fileInputRef.current?.click()}>
              Upload photos or videos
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
            {lightbox.caption && (
              <p className="text-white/80 text-sm text-center mt-3">{lightbox.caption}</p>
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
