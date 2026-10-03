import { auth } from "@/server/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/db/prisma/client";
import { MessagesShell } from "@/features/messages/messages-shell";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Messages | ANVESAH" };

export default async function MessagesPage() {
  const session = await auth();
  if (!session?.user) redirect("/login?callbackUrl=/messages");

  const conversations = await prisma.conversation.findMany({
    where: {
      members: { some: { userId: session.user.id } },
    },
    include: {
      members: {
        include: {
          user: { select: { id: true, name: true, image: true, username: true } },
        },
        take: 5,
      },
      messages: {
        orderBy: { createdAt: "desc" },
        take: 1,
        include: {
          sender: { select: { id: true, name: true } },
        },
      },
    },
    orderBy: { updatedAt: "desc" },
    take: 30,
  });

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <MessagesShell
        conversations={conversations}
        currentUserId={session.user.id ?? ""}
      />
    </div>
  );
}
