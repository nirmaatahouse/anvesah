import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/server/auth";
import { prisma } from "@/db/prisma/client";

export async function PATCH(request: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json() as {
    name?: string;
    username?: string;
    image?: string | null;
    bio?: string;
    location?: string;
    age?: number | null;
    languages?: string[];
    travelStyles?: string[];
    interests?: string[];
    budgetMin?: number | null;
    budgetMax?: number | null;
    pacePreference?: string | null;
    accommodationPreference?: string | null;
    transportPreference?: string | null;
    showAge?: boolean;
    showLocation?: boolean;
  };

  if (body.username) {
    const existing = await prisma.user.findFirst({
      where: { username: body.username, NOT: { id: session.user.id } },
    });
    if (existing) {
      return NextResponse.json({ error: "Username already taken" }, { status: 409 });
    }
  }

  await prisma.user.update({
    where: { id: session.user.id },
    data: {
      ...(body.name !== undefined && { name: body.name.trim() }),
      ...(body.username !== undefined && { username: body.username.trim() || null }),
      ...(body.image !== undefined && { image: body.image }),
      ...(body.bio !== undefined && { bio: body.bio.trim() || null }),
      ...(body.location !== undefined && { location: body.location.trim() || null }),
      ...(body.age !== undefined && { age: body.age }),
      ...(body.languages !== undefined && { languages: body.languages }),
      ...(body.travelStyles !== undefined && { travelStyles: body.travelStyles }),
      ...(body.interests !== undefined && { interests: body.interests }),
      ...(body.budgetMin !== undefined && { budgetMin: body.budgetMin }),
      ...(body.budgetMax !== undefined && { budgetMax: body.budgetMax }),
      ...(body.pacePreference !== undefined && { pacePreference: body.pacePreference }),
      ...(body.accommodationPreference !== undefined && { accommodationPreference: body.accommodationPreference }),
      ...(body.transportPreference !== undefined && { transportPreference: body.transportPreference }),
      ...(body.showAge !== undefined && { showAge: body.showAge }),
      ...(body.showLocation !== undefined && { showLocation: body.showLocation }),
    },
  });

  return NextResponse.json({ success: true });
}
