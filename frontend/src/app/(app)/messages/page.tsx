import { Suspense } from "react"
import type { Metadata } from "next"
import Link from "next/link"
import { MessageSquareIcon } from "lucide-react"

import { ConversationList } from "@/components/messages/conversation-list"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { Skeleton } from "@/components/ui/skeleton"
import { requireAuthenticatedProfile } from "@/lib/auth/session"
import { getUserConversations } from "@/lib/data/messaging"

export const metadata: Metadata = {
  title: "Messages",
}

async function MessagesInboxContent() {
  const { userId } = await requireAuthenticatedProfile()
  const conversations = await getUserConversations(userId)

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Messages</h1>
        <p className="text-sm text-muted-foreground">
          Direct messages with mentors/peers and TeamUp project discussions.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <ConversationList conversations={conversations} />
        </div>
        <div className="hidden lg:col-span-8 lg:flex lg:items-center lg:justify-center lg:rounded-xl lg:border lg:bg-card lg:p-8">
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <MessageSquareIcon />
              </EmptyMedia>
              <EmptyTitle>Select a conversation</EmptyTitle>
              <EmptyDescription>
                Choose a direct message or team chat on the left, or start one from Discover.
              </EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <Button variant="outline" render={<Link href="/discover" />} nativeButton={false}>
                Find Students
              </Button>
            </EmptyContent>
          </Empty>
        </div>
      </div>
    </div>
  )
}

export default function MessagesPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
      <MessagesInboxContent />
    </Suspense>
  )
}
