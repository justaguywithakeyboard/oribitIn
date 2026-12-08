"use server"

import { revalidatePath } from "next/cache"
import { z } from "zod"

import { createClient } from "@/lib/supabase/server"
import { sendMessageSchema } from "@/lib/validators/messaging"
import type { Json } from "@/types/database"

export async function sendMessageAction(input: z.infer<typeof sendMessageSchema>) {
  const parsed = sendMessageSchema.safeParse(input)
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid message." }
  }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: "Not authenticated." }

  const { conversation_id, body, attachments } = parsed.data

  // Verify user is a participant and check other participants for blocks/notifications
  const [{ data: participants }, { data: conv }, { data: senderProfile }] = await Promise.all([
    supabase
      .from("conversation_participants")
      .select("profile_id")
      .eq("conversation_id", conversation_id),
    supabase.from("conversations").select("id, type, title").eq("id", conversation_id).maybeSingle(),
    supabase.from("profiles").select("full_name").eq("id", user.id).single(),
  ])

  if (!conv || !(participants ?? []).some((p) => p.profile_id === user.id)) {
    return { error: "You are not a member of this conversation." }
  }

  const otherIds = (participants ?? [])
    .map((p) => p.profile_id)
    .filter((id) => id !== user.id)

  if (conv.type === "direct" && otherIds.length === 1) {
    const { data: blocked } = await supabase.rpc("is_blocked_between", {
      a: user.id,
      b: otherIds[0],
    })
    if (blocked) {
      return { error: "Cannot message this user due to block settings." }
    }
  }

  const { data: created, error } = await supabase
    .from("messages")
    .insert({
      conversation_id,
      sender_id: user.id,
      body,
      attachments: attachments as unknown as Json,
    })
    .select("*")
    .single()

  if (error || !created) {
    return { error: error?.message ?? "Could not send message." }
  }

  // Notify recipients
  if (otherIds.length > 0) {
    const senderName = senderProfile?.full_name ?? "A PESCE student"
    const title =
      conv.type === "team"
        ? `${senderName} sent a message in ${conv.title ?? "Team Chat"}`
        : `New message from ${senderName}`
    await supabase.from("notifications").insert(
      otherIds.map((recipient_id) => ({
        recipient_id,
        actor_id: user.id,
        type: "new_message",
        title,
        body: body ? body.slice(0, 100) : "Sent an attachment",
        href: `/messages/${conversation_id}`,
      }))
    )
  }

  revalidatePath(`/messages/${conversation_id}`)
  revalidatePath("/messages")
  return { message: created }
}

export async function markConversationReadAction(conversationId: string) {
  const supabase = await createClient()
  const { error } = await supabase.rpc("mark_conversation_read", {
    p_conversation_id: conversationId,
  })
  if (error) return { error: error.message }
  revalidatePath("/messages")
  return { success: true }
}

export async function getSignedChatAttachmentUrlAction(path: string) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: "Not authenticated." }

  const { data, error } = await supabase.storage
    .from("chat-attachments")
    .createSignedUrl(path, 120)

  if (error || !data?.signedUrl) {
    return { error: error?.message ?? "Could not open attachment." }
  }
  return { signedUrl: data.signedUrl }
}
