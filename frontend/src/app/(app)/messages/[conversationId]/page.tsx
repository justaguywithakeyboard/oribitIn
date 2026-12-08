import { Suspense } from "react"
import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { ChatThread, type ChatAttachment, type ChatMessageItem } from "@/components/messages/chat-thread"
import { ConversationList } from "@/components/messages/conversation-list"
import { Skeleton } from "@/components/ui/skeleton"
import { requireAuthenticatedProfile } from "@/lib/auth/session"
import { getUserConversations } from "@/lib/data/messaging"
import { createClient } from "@/lib/supabase/server"

export const metadata: Metadata = {
  title: "Chat",
}

async function ConversationDetailContent({
  params,
}: {
  params: Promise<{ conversationId: string }>
}) {
  const { conversationId } = await params
  const [{ userId, profile: viewer }, supabase] = await Promise.all([
    requireAuthenticatedProfile(),
    createClient(),
  ])

  const [conversations, { data: participantRows }, { data: rawMessages }] = await Promise.all([
    getUserConversations(userId),
    supabase
      .from("conversation_participants")
      .select("profile_id")
      .eq("conversation_id", conversationId),
    supabase
      .from("messages")
      .select("*")
      .eq("conversation_id", conversationId)
      .eq("is_deleted", false)
      .order("created_at", { ascending: true })
      .limit(100),
  ])

  const currentConv = conversations.find((c) => c.id === conversationId)
  if (!currentConv) notFound()

  const participantIds = (participantRows ?? []).map((p) => p.profile_id)
  const { data: profileRows } =
    participantIds.length > 0
      ? await supabase
          .from("profiles")
          .select("id, full_name, avatar_url, username")
          .in("id", participantIds)
      : { data: [] }

  const profileMap = new Map((profileRows ?? []).map((p) => [p.id, p]))

  const mappedMessages: ChatMessageItem[] = (rawMessages ?? []).map((m) => {
    const sender = profileMap.get(m.sender_id)
    return {
      id: m.id,
      conversation_id: m.conversation_id,
      sender_id: m.sender_id,
      body: m.body,
      attachments: Array.isArray(m.attachments) ? (m.attachments as ChatAttachment[]) : [],
      created_at: m.created_at,
      sender_name: sender?.full_name ?? "PESCE Student",
      sender_avatar: sender?.avatar_url ?? null,
    }
  })

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <div className="hidden lg:col-span-4 lg:block">
        <ConversationList conversations={conversations} activeId={conversationId} />
      </div>
      <div className="lg:col-span-8">
        <ChatThread
          conversationId={conversationId}
          title={currentConv.title}
          subtitle={currentConv.subtitle}
          teamId={currentConv.team_id}
          otherUsername={currentConv.other_username}
          viewerId={userId}
          viewerName={viewer.full_name}
          viewerAvatar={viewer.avatar_url}
          initialMessages={mappedMessages}
          participants={profileRows ?? []}
        />
      </div>
    </div>
  )
}

export default function ConversationPage({
  params,
}: {
  params: Promise<{ conversationId: string }>
}) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
      <ConversationDetailContent params={params} />
    </Suspense>
  )
}
