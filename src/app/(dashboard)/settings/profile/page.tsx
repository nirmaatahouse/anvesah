import { redirect } from "next/navigation";
import { auth } from "@/server/auth";
import { prisma } from "@/db/prisma/client";
import { EditProfileForm } from "@/features/profile/edit-profile-form";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Edit Profile | ANVESAH" };

export default async function EditProfilePage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login?callbackUrl=/settings/profile");

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      id: true,
      name: true,
      username: true,
      image: true,
      bio: true,
      location: true,
      age: true,
      languages: true,
      travelStyles: true,
      interests: true,
      budgetMin: true,
      budgetMax: true,
      pacePreference: true,
      accommodationPreference: true,
      transportPreference: true,
      showAge: true,
      showLocation: true,
    },
  });

  if (!user) redirect("/login");

  return (
    <div className="container mx-auto max-w-2xl px-4 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Edit profile</h1>
        <p className="text-sm text-muted-foreground mt-1">Update your public profile information</p>
      </div>
      <EditProfileForm user={user} />
    </div>
  );
}
