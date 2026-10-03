import { auth } from "@/server/auth";
import { redirect } from "next/navigation";
import { CreateTripForm } from "@/features/trips/create-trip-form";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Create Trip | ANVESAH",
};

export default async function CreateTripPage() {
  const session = await auth();
  if (!session?.user) redirect("/login?callbackUrl=/trips/create");

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="mb-8">
        <h1 className="text-2xl font-bold">Create a new trip</h1>
        <p className="text-muted-foreground mt-1 text-sm">
          Share your adventure with other travelers and find your perfect crew.
        </p>
      </div>
      <CreateTripForm userId={session.user.id ?? ""} />
    </div>
  );
}
