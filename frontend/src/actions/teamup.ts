"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { z } from "zod"

import { createClient } from "@/lib/supabase/server"
import {
  applyToTeamSchema,
  createTeamSchema,
  projectLinkSchema,
  respondTeamApplicationSchema,
  teammateListingSchema,
} from "@/lib/validators/teamup"
import type { Json, RecruitmentStatus } from "@/types/database"

function makeSlug(title: string): string {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 36)
  return `${base || "team"}-${crypto.randomUUID().slice(0, 6)}`
}

export async function createTeamAction(input: z.infer<typeof createTeamSchema>) {
  const parsed = createTeamSchema.safeParse(input)
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid team details." }
  }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: "Not authenticated." }

  const d = parsed.data
  const { data: created, error } = await supabase
    .from("teams")
    .insert({
      leader_id: user.id,
      title: d.title,
      slug: makeSlug(d.title),
      description: d.description,
      category: d.category,
      required_skills: d.required_skills,
      preferred_experience: d.preferred_experience || null,
      open_roles: d.open_roles as unknown as Json,
      max_members: d.max_members,
      cross_department_open: d.cross_department_open,
      event_deadline: d.event_deadline || null,
      project_links: d.project_links as unknown as Json,
    })
    .select("id")
    .single()

  if (error || !created) {
    return { error: error?.message ?? "Could not create team." }
  }

  revalidatePath("/teamup")
  revalidatePath("/dashboard")
  redirect(`/teamup/${created.id}`)
}

export async function updateTeamStatusAction(teamId: string, status: RecruitmentStatus) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: "Not authenticated." }

  const { error } = await supabase
    .from("teams")
    .update({ recruitment_status: status })
    .eq("id", teamId)
    .eq("leader_id", user.id)

  if (error) return { error: error.message }
  revalidatePath(`/teamup/${teamId}`)
  revalidatePath("/teamup")
  return { success: true }
}

export async function addTeamLinkAction(
  teamId: string,
  link: z.infer<typeof projectLinkSchema>
) {
  const parsed = projectLinkSchema.safeParse(link)
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid URL." }
  }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: "Not authenticated." }

  const { data: team } = await supabase
    .from("teams")
    .select("project_links")
    .eq("id", teamId)
    .eq("leader_id", user.id)
    .maybeSingle()

  if (!team) return { error: "Team not found or unauthorized." }
  const existing = Array.isArray(team.project_links) ? (team.project_links as Json[]) : []
  const nextLinks: Json = [...existing, parsed.data]

  const { error } = await supabase
    .from("teams")
    .update({ project_links: nextLinks })
    .eq("id", teamId)
    .eq("leader_id", user.id)

  if (error) return { error: error.message }
  revalidatePath(`/teamup/${teamId}`)
  return { success: true }
}

export async function removeTeamLinkAction(teamId: string, index: number) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: "Not authenticated." }

  const { data: team } = await supabase
    .from("teams")
    .select("project_links")
    .eq("id", teamId)
    .eq("leader_id", user.id)
    .maybeSingle()

  if (!team) return { error: "Team not found." }
  const existing = Array.isArray(team.project_links) ? (team.project_links as Json[]) : []
  const nextLinks: Json = existing.filter((_, i) => i !== index)

  const { error } = await supabase
    .from("teams")
    .update({ project_links: nextLinks })
    .eq("id", teamId)
    .eq("leader_id", user.id)

  if (error) return { error: error.message }
  revalidatePath(`/teamup/${teamId}`)
  return { success: true }
}

export async function applyToTeamAction(input: z.infer<typeof applyToTeamSchema>) {
  const parsed = applyToTeamSchema.safeParse(input)
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid application." }
  }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: "Not authenticated." }

  const { data: team } = await supabase
    .from("teams")
    .select("id, title, leader_id, recruitment_status")
    .eq("id", parsed.data.team_id)
    .maybeSingle()

  if (!team) return { error: "Team not found." }
  if (team.leader_id === user.id) return { error: "You lead this team." }
  if (team.recruitment_status !== "open") {
    return { error: "This team is not currently accepting join requests." }
  }

  const { error } = await supabase.from("team_join_requests").insert({
    team_id: team.id,
    applicant_id: user.id,
    desired_role: parsed.data.desired_role || null,
    message: parsed.data.message,
    relevant_links: parsed.data.relevant_links,
  })

  if (error) {
    if (error.code === "23505") {
      return { error: "You already have a pending request for this team." }
    }
    return { error: error.message }
  }

  const { data: applicant } = await supabase
    .from("profiles")
    .select("full_name")
    .eq("id", user.id)
    .single()

  await supabase.from("notifications").insert({
    recipient_id: team.leader_id,
    actor_id: user.id,
    type: "team_join_request",
    title: `${applicant?.full_name ?? "A student"} requested to join ${team.title}`,
    body: parsed.data.desired_role ? `Role: ${parsed.data.desired_role}` : null,
    href: `/teamup/${team.id}`,
  })

  revalidatePath(`/teamup/${team.id}`)
  revalidatePath("/teamup")
  return { success: true }
}

export async function respondTeamApplicationAction(
  input: z.infer<typeof respondTeamApplicationSchema>
) {
  const parsed = respondTeamApplicationSchema.safeParse(input)
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid response." }
  }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: "Not authenticated." }

  const { data: req } = await supabase
    .from("team_join_requests")
    .select("*")
    .eq("id", parsed.data.request_id)
    .eq("status", "pending")
    .maybeSingle()

  if (!req) return { error: "Pending join request not found." }

  const { data: team } = await supabase
    .from("teams")
    .select("id, title, leader_id, max_members")
    .eq("id", req.team_id)
    .eq("leader_id", user.id)
    .maybeSingle()

  if (!team) return { error: "Only the team leader can review join requests." }

  if (parsed.data.decision === "accepted") {
    const { count: currentMembers } = await supabase
      .from("team_members")
      .select("*", { count: "exact", head: true })
      .eq("team_id", team.id)

    if ((currentMembers ?? 0) >= team.max_members) {
      return { error: "Team is already at max capacity." }
    }

    const { error: memberErr } = await supabase.from("team_members").insert({
      team_id: team.id,
      profile_id: req.applicant_id,
      role_title: req.desired_role || "Member",
      is_leader: false,
    })

    if (memberErr && memberErr.code !== "23505") {
      return { error: memberErr.message }
    }
  }

  const { error: updateErr } = await supabase
    .from("team_join_requests")
    .update({
      status: parsed.data.decision,
      reviewed_by: user.id,
      responded_at: new Date().toISOString(),
    })
    .eq("id", req.id)

  if (updateErr) return { error: updateErr.message }

  await supabase.from("notifications").insert({
    recipient_id: req.applicant_id,
    actor_id: user.id,
    type: parsed.data.decision === "accepted" ? "team_join_accepted" : "team_join_rejected",
    title:
      parsed.data.decision === "accepted"
        ? `You were accepted into ${team.title}!`
        : `Update on your join request for ${team.title}`,
    body:
      parsed.data.decision === "accepted"
        ? "You now have access to the Team Discussion chat."
        : null,
    href: `/teamup/${team.id}`,
  })

  revalidatePath(`/teamup/${team.id}`)
  revalidatePath("/teamup")
  revalidatePath("/messages")
  return { success: true }
}

export async function removeTeamMemberAction(teamId: string, memberProfileId: string) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: "Not authenticated." }

  const { error } = await supabase
    .from("team_members")
    .delete()
    .eq("team_id", teamId)
    .eq("profile_id", memberProfileId)
    .eq("is_leader", false)

  if (error) return { error: error.message }
  revalidatePath(`/teamup/${teamId}`)
  revalidatePath("/teamup")
  return { success: true }
}

export async function upsertTeammateListingAction(
  input: z.infer<typeof teammateListingSchema>,
  listingId?: string
) {
  const parsed = teammateListingSchema.safeParse(input)
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid listing." }
  }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: "Not authenticated." }

  const payload = {
    profile_id: user.id,
    headline: parsed.data.headline,
    bio: parsed.data.bio,
    preferred_categories: parsed.data.preferred_categories,
    skills: parsed.data.skills,
    preferred_roles: parsed.data.preferred_roles,
    availability: parsed.data.availability || null,
    is_active: parsed.data.is_active,
  }

  if (listingId) {
    const { error } = await supabase
      .from("teammate_listings")
      .update(payload)
      .eq("id", listingId)
      .eq("profile_id", user.id)
    if (error) return { error: error.message }
  } else {
    const { error } = await supabase.from("teammate_listings").insert(payload)
    if (error) return { error: error.message }
  }

  revalidatePath("/teamup")
  return { success: true }
}

export async function deleteTeammateListingAction(listingId: string) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: "Not authenticated." }

  const { error } = await supabase
    .from("teammate_listings")
    .delete()
    .eq("id", listingId)
    .eq("profile_id", user.id)

  if (error) return { error: error.message }
  revalidatePath("/teamup")
  return { success: true }
}
