import { MessageSquare } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { formatDate, initials } from "@/lib/utils";
import Link from "next/link";
import type { Conversation, ConversationMember, Message, User } from "@prisma/client";

type ConversationWithDetails = Conversation & {
  members: (ConversationMember & {
    user: Pick<User, "id" | "name" | "image" | "username">;
  })[];
  messages: (Message & {
    sender: Pick<User, "id" | "name">;
  })[];
};

export function MessagesShell({
  conversations,
  currentUserId,
}: {
  conversations: ConversationWithDetails[];
  currentUserId: string;
}) {
  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Messages</h1>

      {conversations.length === 0 ? (
        <EmptyState
          icon={MessageSquare}
          title="No conversations yet"
          description="Join a trip to connect with other travelers and start chatting."
        />
      ) : (
        <div className="space-y-2">
          {conversations.map((convo) => {
            const lastMessage = convo.messages[0];
            const otherMembers = convo.members.filter((m) => m.userId !== currentUserId);
            const displayName = convo.title ?? otherMembers[0]?.user.name ?? "Unknown";

            return (
              <Link
                key={convo.id}
                href={`/messages/${convo.id}`}
                className="flex items-center gap-4 p-4 bg-card border border-border rounded-xl hover:border-primary/30 hover:bg-accent/20 transition-all"
              >
                <div className="flex -space-x-2 flex-shrink-0">
                  {otherMembers.slice(0, 3).map(({ user }) => (
                    <Avatar key={user.id} className="h-10 w-10 border-2 border-background">
                      <AvatarImage src={user.image ?? undefined} />
                      <AvatarFallback className="gradient-brand text-white text-xs">
                        {initials(user.name ?? "?")}
                      </AvatarFallback>
                    </Avatar>
                  ))}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-0.5">
                    <p className="font-medium text-sm truncate">{displayName}</p>
                    {convo.tripId && (
                      <Badge variant="secondary" className="text-xs shrink-0">Trip</Badge>
                    )}
                  </div>
                  {lastMessage ? (
                    <p className="text-xs text-muted-foreground truncate">
                      <span className="font-medium">
                        {lastMessage.senderId === currentUserId ? "You" : lastMessage.sender.name}:
                      </span>{" "}
                      {lastMessage.content}
                    </p>
                  ) : (
                    <p className="text-xs text-muted-foreground">No messages yet</p>
                  )}
                </div>

                <div className="text-xs text-muted-foreground flex-shrink-0">
                  {lastMessage
                    ? formatDate(lastMessage.createdAt, "relative")
                    : formatDate(convo.createdAt, "relative")}
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
