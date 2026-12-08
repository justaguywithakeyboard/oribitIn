"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { z } from "zod"

import { createClient } from "@/lib/supabase/server"
import {
  achievementOrExpSchema,
  profileInfoSchema,
  projectSchema,
  reportSchema,
} from "@/lib/validators/profile"
import type { Json, ProfileVisibility } from "@/types/database"

export async function updateProfileInfoAction(input: z.infer<typeof profileInfoSchema>) {
  const parsed = profileInfoSchema.safeParse(input)
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid profile information." }
  }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: "Not authenticated." }

  const d = parsed.data
  const { data: existing } = await supabase
    .from("profiles")
    .select("id")
    .eq("username", d.username)
    .neq("id", user.id)
    .maybeSingle()

  if (existing) {
    return { error: "That username is already in use." }
  }

  const { error } = await supabase
    .from("profiles")
    .update({
      full_name: d.full_name,
      username: d.username,
      headline: d.headline || null,
      bio: d.bio || null,
      degree_program: d.degree_program,
      department: d.department,
      academic_year: d.academic_year,
      semester: d.semester,
      is_mentor: d.is_mentor,
      mentor_capacity: d.mentor_capacity,
      mentor_headline: d.is_mentor ? d.mentor_headline || null : null,
      availability_note: d.availability_note || null,
      github_url: d.github_url || null,
      linkedin_url: d.linkedin_url || null,
      portfolio_url: d.portfolio_url || null,
    })
    .eq("id", user.id)

  if (error) return { error: error.message }

  revalidatePath("/profile")
  revalidatePath(`/u/${d.username}`)
  revalidatePath("/dashboard")
  revalidatePath("/discover")
  return { success: true }
}

export async function updateAvatarUrlAction(avatarUrl: string) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: "Not authenticated." }

  const { error } = await supabase
    .from("profiles")
    .update({ avatar_url: avatarUrl })
    .eq("id", user.id)

  if (error) return { error: error.message }
  revalidatePath("/profile")
  revalidatePath("/dashboard")
  return { success: true }
}

export async function updateSkillsAndInterestsAction(payload: {
  hasSkillIds: string[]
  teachSkillIds: string[]
  learnSkillIds: string[]
  interestIds: string[]
}) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: "Not authenticated." }

  await supabase.from("profile_skills").delete().eq("profile_id", user.id)

  const rows: Array<{
    profile_id: string
    skill_id: string
    intent: "has" | "teach" | "learn"
    proficiency: number
  }> = []

  for (const id of new Set(payload.hasSkillIds)) {
    rows.push({ profile_id: user.id, skill_id: id, intent: "has", proficiency: 3 })
  }
  for (const id of new Set(payload.teachSkillIds)) {
    rows.push({ profile_id: user.id, skill_id: id, intent: "teach", proficiency: 4 })
  }
  for (const id of new Set(payload.learnSkillIds)) {
    rows.push({ profile_id: user.id, skill_id: id, intent: "learn", proficiency: 1 })
  }

  if (rows.length > 0) {
    const { error } = await supabase.from("profile_skills").insert(rows)
    if (error) return { error: error.message }
  }

  await supabase.from("profile_interests").delete().eq("profile_id", user.id)
  const interestIds = Array.from(new Set(payload.interestIds))
  if (interestIds.length > 0) {
    const { error } = await supabase
      .from("profile_interests")
      .insert(interestIds.map((interest_id) => ({ profile_id: user.id, interest_id })))
    if (error) return { error: error.message }
  }

  revalidatePath("/profile")
  revalidatePath("/dashboard")
  revalidatePath("/discover")
  revalidatePath("/mentorship")
  return { success: true }
}

export async function addProjectAction(input: z.infer<typeof projectSchema>) {
  const parsed = projectSchema.safeParse(input)
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid project data." }
  }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: "Not authenticated." }

  const { error } = await supabase.from("profile_projects").insert({
    profile_id: user.id,
    title: parsed.data.title,
    description: parsed.data.description,
    tech_stack: parsed.data.tech_stack,
    repo_url: parsed.data.repo_url || null,
    demo_url: parsed.data.demo_url || null,
  })

  if (error) return { error: error.message }
  revalidatePath("/profile")
  return { success: true }
}

export async function deleteProjectAction(projectId: string) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: "Not authenticated." }

  const { error } = await supabase
    .from("profile_projects")
    .delete()
    .eq("id", projectId)
    .eq("profile_id", user.id)

  if (error) return { error: error.message }
  revalidatePath("/profile")
  return { success: true }
}

export async function addAchievementOrExpAction(
  input: z.infer<typeof achievementOrExpSchema>
) {
  const parsed = achievementOrExpSchema.safeParse(input)
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid entry." }
  }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: "Not authenticated." }

  const col = parsed.data.kind === "achievement" ? "achievements" : "experience"
  const { data: profile } = await supabase
    .from("profiles")
    .select("achievements, experience")
    .eq("id", user.id)
    .single()

  const existing = Array.isArray(profile?.[col]) ? (profile[col] as Json[]) : []
  const nextEntry = {
    id: crypto.randomUUID(),
    title: parsed.data.title,
    subtitle: parsed.data.subtitle,
    year: parsed.data.year,
  }

  const nextArray: Json = [...existing, nextEntry]
  const payload =
    parsed.data.kind === "achievement"
      ? { achievements: nextArray }
      : { experience: nextArray }

  const { error } = await supabase.from("profiles").update(payload).eq("id", user.id)

  if (error) return { error: error.message }
  revalidatePath("/profile")
  return { success: true }
}

export async function removeAchievementOrExpAction(
  kind: "achievement" | "experience",
  index: number
) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: "Not authenticated." }

  const col = kind === "achievement" ? "achievements" : "experience"
  const { data: profile } = await supabase
    .from("profiles")
    .select("achievements, experience")
    .eq("id", user.id)
    .single()

  const existing = Array.isArray(profile?.[col]) ? (profile[col] as Json[]) : []
  const filtered: Json = existing.filter((_, i) => i !== index)
  const payload = kind === "achievement" ? { achievements: filtered } : { experience: filtered }

  const { error } = await supabase.from("profiles").update(payload).eq("id", user.id)

  if (error) return { error: error.message }
  revalidatePath("/profile")
  return { success: true }
}

export async function updateVisibilityAction(visibility: ProfileVisibility) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: "Not authenticated." }

  const { error } = await supabase
    .from("profiles")
    .update({ visibility })
    .eq("id", user.id)

  if (error) return { error: error.message }
  revalidatePath("/profile")
  revalidatePath("/discover")
  return { success: true }
}

export async function blockUserAction(targetUserId: string) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: "Not authenticated." }

  const { error } = await supabase.from("user_blocks").insert({
    blocker_id: user.id,
    blocked_id: targetUserId,
  })

  if (error) return { error: error.message }
  revalidatePath("/discover")
  revalidatePath("/mentorship")
  revalidatePath("/messages")
  revalidatePath("/profile")
  return { success: true }
}

export async function unblockUserAction(targetUserId: string) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: "Not authenticated." }

  const { error } = await supabase
    .from("user_blocks")
    .delete()
    .eq("blocker_id", user.id)
    .eq("blocked_id", targetUserId)

  if (error) return { error: error.message }
  revalidatePath("/profile")
  revalidatePath("/discover")
  return { success: true }
}

export async function submitReportAction(input: z.infer<typeof reportSchema>) {
  const parsed = reportSchema.safeParse(input)
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid report." }
  }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: "Not authenticated." }

  const { error } = await supabase.from("content_reports").insert({
    reporter_id: user.id,
    target_type: parsed.data.target_type,
    target_id: parsed.data.target_id,
    reported_user_id: parsed.data.reported_user_id ?? null,
    reason: parsed.data.reason,
    details: parsed.data.details || null,
  })

  if (error) return { error: error.message }
  return { success: true }
}

export async function startDirectChatAction(otherUserId: string) {
  const supabase = await createClient()
  const { data: conversationId, error } = await supabase.rpc(
    "get_or_create_direct_conversation",
    { p_other_user_id: otherUserId }
  )

  if (error || !conversationId) {
    return { error: error?.message ?? "Could not start conversation." }
  }

  redirect(`/messages/${conversationId}`)
}
