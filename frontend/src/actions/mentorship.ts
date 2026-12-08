"use server"

import { revalidatePath } from "next/cache"
import { z } from "zod"

import { createClient } from "@/lib/supabase/server"
import {
  endMentorshipSchema,
  respondMentorshipRequestSchema,
  sendMentorshipRequestSchema,
} from "@/lib/validators/mentorship"

export async function sendMentorshipRequestAction(
  input: z.infer<typeof sendMentorshipRequestSchema>
) {
  const parsed = sendMentorshipRequestSchema.safeParse(input)
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid mentorship request." }
  }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: "Not authenticated." }

  const { mentor_id, message, topics } = parsed.data
  if (mentor_id === user.id) {
    return { error: "You cannot request mentorship from yourself." }
  }

  // Verify mentor availability & capacity
  const [{ data: mentor }, { count: activeCount }, { data: menteeProfile }] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, full_name, is_mentor, mentor_capacity")
      .eq("id", mentor_id)
      .maybeSingle(),
    supabase
      .from("mentorship_connections")
      .select("*", { count: "exact", head: true })
      .eq("mentor_id", mentor_id)
      .eq("status", "active"),
    supabase.from("profiles").select("full_name").eq("id", user.id).single(),
  ])

  if (!mentor || !mentor.is_mentor) {
    return { error: "This student is not currently accepting mentorship requests." }
  }
  if ((activeCount ?? 0) >= mentor.mentor_capacity) {
    return { error: `${mentor.full_name} is currently at mentorship capacity.` }
  }

  const { data: created, error } = await supabase
    .from("mentorship_requests")
    .insert({
      mentee_id: user.id,
      mentor_id,
      message,
      topics,
    })
    .select("id")
    .single()

  if (error) {
    if (error.code === "23505") {
      return { error: "You already have a pending mentorship request with this mentor." }
    }
    return { error: error.message }
  }

  await supabase.from("notifications").insert({
    recipient_id: mentor_id,
    actor_id: user.id,
    type: "mentorship_request",
    title: `${menteeProfile?.full_name ?? "A PESCE student"} sent a mentorship request`,
    body: message.slice(0, 120),
    href: "/mentorship?tab=requests",
    metadata: { request_id: created.id },
  })

  revalidatePath("/mentorship")
  revalidatePath("/dashboard")
  return { success: true }
}

export async function respondMentorshipRequestAction(
  input: z.infer<typeof respondMentorshipRequestSchema>
) {
  const parsed = respondMentorshipRequestSchema.safeParse(input)
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid response." }
  }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: "Not authenticated." }

  const { data: req } = await supabase
    .from("mentorship_requests")
    .select("*")
    .eq("id", parsed.data.request_id)
    .eq("mentor_id", user.id)
    .eq("status", "pending")
    .maybeSingle()

  if (!req) {
    return { error: "Pending mentorship request not found." }
  }

  const now = new Date().toISOString()
  const { error: updateErr } = await supabase
    .from("mentorship_requests")
    .update({
      status: parsed.data.decision,
      response_note: parsed.data.response_note || null,
      responded_at: now,
    })
    .eq("id", req.id)

  if (updateErr) return { error: updateErr.message }

  if (parsed.data.decision === "accepted") {
    const { error: connErr } = await supabase.from("mentorship_connections").insert({
      mentor_id: user.id,
      mentee_id: req.mentee_id,
      request_id: req.id,
      focus_areas: req.topics,
      status: "active",
    })
    if (connErr && connErr.code !== "23505") {
      return { error: connErr.message }
    }
  }

  const { data: mentorProfile } = await supabase
    .from("profiles")
    .select("full_name")
    .eq("id", user.id)
    .single()

  await supabase.from("notifications").insert({
    recipient_id: req.mentee_id,
    actor_id: user.id,
    type: parsed.data.decision === "accepted" ? "mentorship_accepted" : "mentorship_rejected",
    title:
      parsed.data.decision === "accepted"
        ? `${mentorProfile?.full_name ?? "Your mentor"} accepted your mentorship request`
        : `${mentorProfile?.full_name ?? "Mentor"} responded to your mentorship request`,
    body: parsed.data.response_note || null,
    href:
      parsed.data.decision === "accepted"
        ? "/mentorship?tab=connections"
        : "/mentorship?tab=requests",
  })

  revalidatePath("/mentorship")
  revalidatePath("/dashboard")
  return { success: true }
}

export async function cancelMentorshipRequestAction(requestId: string) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: "Not authenticated." }

  const { error } = await supabase
    .from("mentorship_requests")
    .update({ status: "cancelled", responded_at: new Date().toISOString() })
    .eq("id", requestId)
    .eq("mentee_id", user.id)
    .eq("status", "pending")

  if (error) return { error: error.message }
  revalidatePath("/mentorship")
  return { success: true }
}

export async function endMentorshipConnectionAction(
  input: z.infer<typeof endMentorshipSchema>
) {
  const parsed = endMentorshipSchema.safeParse(input)
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid request." }
  }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: "Not authenticated." }

  const { data: conn } = await supabase
    .from("mentorship_connections")
    .select("*")
    .eq("id", parsed.data.connection_id)
    .eq("status", "active")
    .maybeSingle()

  if (!conn || (conn.mentor_id !== user.id && conn.mentee_id !== user.id)) {
    return { error: "Active mentorship connection not found." }
  }

  const { error } = await supabase
    .from("mentorship_connections")
    .update({
      status: "ended",
      ended_by: user.id,
      end_reason: parsed.data.end_reason || null,
      ended_at: new Date().toISOString(),
    })
    .eq("id", conn.id)

  if (error) return { error: error.message }

  const otherId = conn.mentor_id === user.id ? conn.mentee_id : conn.mentor_id
  const { data: me } = await supabase
    .from("profiles")
    .select("full_name")
    .eq("id", user.id)
    .single()

  await supabase.from("notifications").insert({
    recipient_id: otherId,
    actor_id: user.id,
    type: "mentorship_ended",
    title: `${me?.full_name ?? "A participant"} ended a mentorship connection`,
    body: parsed.data.end_reason || null,
    href: "/mentorship?tab=connections",
  })

  revalidatePath("/mentorship")
  revalidatePath("/dashboard")
  return { success: true }
}
