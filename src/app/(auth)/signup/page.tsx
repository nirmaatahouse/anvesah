import { Metadata } from "next";
import { SignupForm } from "@/features/auth/signup-form";
import { auth } from "@/server/auth";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "Create account",
};

export default async function SignupPage() {
  const session = await auth();
  if (session?.user) redirect("/dashboard");

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Create your account</h1>
        <p className="text-muted-foreground text-sm mt-1">Start planning trips with like-minded travelers</p>
      </div>
      <SignupForm />
    </div>
  );
}
