import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/server/auth";
import { writeFile, mkdir } from "fs/promises";
import { join } from "path";
import { randomUUID } from "crypto";

export async function POST(request: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const formData = await request.formData();
  const file = formData.get("file") as File | null;

  if (!file) {
    return NextResponse.json({ error: "No file provided" }, { status: 400 });
  }

  const allowedTypes = ["image/jpeg", "image/png", "image/webp", "image/gif", "video/mp4", "video/webm"];
  if (!allowedTypes.includes(file.type)) {
    return NextResponse.json({ error: "File type not allowed" }, { status: 400 });
  }

  const maxSize = file.type.startsWith("video/") ? 50 * 1024 * 1024 : 10 * 1024 * 1024;
  if (file.size > maxSize) {
    return NextResponse.json({ error: "File too large" }, { status: 400 });
  }

  const ext = file.name.split(".").pop() ?? "jpg";
  const filename = `${randomUUID()}.${ext}`;
  const userDir = join(process.cwd(), "public", "uploads", "memories", session.user.id);

  await mkdir(userDir, { recursive: true });
  const bytes = await file.arrayBuffer();
  await writeFile(join(userDir, filename), Buffer.from(bytes));

  const url = `/uploads/memories/${session.user.id}/${filename}`;
  const type = file.type.startsWith("video/") ? "VIDEO" : "IMAGE";

  return NextResponse.json({ url, type });
}
