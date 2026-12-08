import { createClient } from "@/lib/supabase/server"

export type ConversationListItem = {
  id: string
  type: "direct" | "team"
  team_id: string | null
  title: string
  subtitle: string
  avatar_url: string | null
  other_user_id: string | null
  other_username: string | null
  unread_count: number
  last_message_at: string | null
  last_message_preview: string | null
}

export async function getUserConversations(userId: string): Promise<ConversationListItem[]> {
  const supabase = await createClient()

  const { data: myParticipations } = await supabase
    .from("conversation_participants")
    .select("conversation_id, unread_count")
    .eq("profile_id", userId)

  const convIds = (myParticipations ?? []).map((p) => p.conversation_id)
  if (convIds.length === 0) return []

  const unreadByConv = new Map(
    (myParticipations ?? []).map((p) => [p.conversation_id, p.unread_count])
  )

  const [{ data: conversations }, { data: allParticipants }] = await Promise.all([
    supabase
      .from("conversations")
      .select("*")
      .in("id", convIds)
      .order("last_message_at", { ascending: false, nullsFirst: false })
      .order("created_at", { ascending: false }),
    supabase
      .from("conversation_participants")
      .select("conversation_id, profile_id")
      .in("conversation_id", convIds),
  ])

  const otherProfileIds = Array.from(
    new Set(
      (allParticipants ?? [])
        .filter((p) => p.profile_id !== userId)
        .map((p) => p.profile_id)
    )
  )

  const { data: profiles } =
    otherProfileIds.length > 0
      ? await supabase
          .from("profiles")
          .select("id, username, full_name, avatar_url, department, academic_year")
          .in("id", otherProfileIds)
      : { data: [] }

  const profileMap = new Map((profiles ?? []).map((p) => [p.id, p]))

  const otherByConv = new Map<string, string>()
  for (const p of allParticipants ?? []) {
    if (p.profile_id !== userId && !otherByConv.has(p.conversation_id)) {
      otherByConv.set(p.conversation_id, p.profile_id)
    }
  }

  return (conversations ?? []).map((conv) => {
    const otherId = conv.type === "direct" ? otherByConv.get(conv.id) ?? null : null
    const otherProfile = otherId ? profileMap.get(otherId) : undefined

    return {
      id: conv.id,
      type: conv.type,
      team_id: conv.team_id,
      title:
        conv.type === "team"
          ? conv.title ?? "Team Discussion"
          : otherProfile?.full_name ?? "PESCE Student",
      subtitle:
        conv.type === "team"
          ? "Team Discussion"
          : otherProfile
            ? `${otherProfile.department} · Year ${otherProfile.academic_year}`
            : "Direct Message",
      avatar_url: otherProfile?.avatar_url ?? null,
      other_user_id: otherId,
      other_username: otherProfile?.username ?? null,
      unread_count: unreadByConv.get(conv.id) ?? 0,
      last_message_at: conv.last_message_at,
      last_message_preview: conv.last_message_preview,
    }
  })
}
