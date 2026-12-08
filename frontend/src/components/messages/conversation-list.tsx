import Link from "next/link"
import { MessageSquareIcon, UsersIcon } from "lucide-react"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import type { ConversationListItem } from "@/lib/data/messaging"
import { cn, getInitials } from "@/lib/utils"

export function ConversationList({
  conversations,
  activeId,
}: {
  conversations: ConversationListItem[]
  activeId?: string
}) {
  if (conversations.length === 0) {
    return (
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <MessageSquareIcon />
          </EmptyMedia>
          <EmptyTitle>No conversations yet</EmptyTitle>
          <EmptyDescription>
            Message a student from Discover, Mentorship, or join a TeamUp squad.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    )
  }

  return (
    <div className="flex flex-col gap-1.5">
      {conversations.map((conv) => {
        const isActive = conv.id === activeId
        return (
          <Link
            key={conv.id}
            href={`/messages/${conv.id}`}
            className={cn(
              "flex items-center gap-3 rounded-lg border p-3 transition-colors hover:bg-muted/50",
              isActive && "border-primary/40 bg-muted"
            )}
          >
            {conv.type === "team" ? (
              <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                <UsersIcon className="size-5" />
              </div>
            ) : (
              <Avatar className="size-10 shrink-0">
                <AvatarImage src={conv.avatar_url ?? undefined} alt={conv.title} />
                <AvatarFallback>{getInitials(conv.title)}</AvatarFallback>
              </Avatar>
            )}

            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-sm font-medium">{conv.title}</span>
                {conv.unread_count > 0 && (
                  <Badge variant="default" className="shrink-0 whitespace-nowrap px-1.5 py-0 text-[10px]">
                    {conv.unread_count}
                  </Badge>
                )}
              </div>
              <span className="truncate text-xs text-muted-foreground">
                {conv.last_message_preview || conv.subtitle}
              </span>
            </div>
          </Link>
        )
      })}
    </div>
  )
}
