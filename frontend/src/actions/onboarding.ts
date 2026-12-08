"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"

import { createClient } from "@/lib/supabase/server"
import { onboardingSchema, type OnboardingInput } from "@/lib/validators/auth"

export async function completeOnboardingAction(input: OnboardingInput) {
  const parsed = onboardingSchema.safeParse(input)
  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Please review your onboarding details.",
    }
  }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return { error: "Session expired. Please sign in again." }
  }

  const data = parsed.data

  // Check username availability
  const { data: existingUsername } = await supabase
    .from("profiles")
    .select("id")
    .eq("username", data.username)
    .neq("id", user.id)
    .maybeSingle()

  if (existingUsername) {
    return { error: "That username is already taken. Try adding your department or grad year." }
  }

  const { error: updateErr } = await supabase
    .from("profiles")
    .update({
      full_name: data.full_name,
      username: data.username,
      headline: data.headline,
      degree_program: data.degree_program,
      department: data.department,
      academic_year: data.academic_year,
      semester: data.semester,
      is_mentor: data.is_mentor,
      mentor_capacity: data.mentor_capacity,
      mentor_headline: data.is_mentor ? data.mentor_headline || null : null,
      availability_note: data.availability_note || null,
      github_url: data.github_url || null,
      linkedin_url: data.linkedin_url || null,
      onboarding_completed: true,
    })
    .eq("id", user.id)

  if (updateErr) {
    return { error: updateErr.message }
  }

  // Replace profile_skills cleanly
  await supabase.from("profile_skills").delete().eq("profile_id", user.id)

  const skillRows: Array<{
    profile_id: string
    skill_id: string
    intent: "has" | "teach" | "learn"
    proficiency: number
  }> = []

  const dedupedHas = new Set(data.has_skill_ids)
  const dedupedTeach = new Set(data.teach_skill_ids)
  const dedupedLearn = new Set(data.learn_skill_ids)

  for (const skill_id of dedupedHas) {
    skillRows.push({ profile_id: user.id, skill_id, intent: "has", proficiency: 3 })
  }
  for (const skill_id of dedupedTeach) {
    skillRows.push({ profile_id: user.id, skill_id, intent: "teach", proficiency: 4 })
  }
  for (const skill_id of dedupedLearn) {
    skillRows.push({ profile_id: user.id, skill_id, intent: "learn", proficiency: 1 })
  }

  if (skillRows.length > 0) {
    const { error: skillsErr } = await supabase.from("profile_skills").insert(skillRows)
    if (skillsErr) {
      return { error: skillsErr.message }
    }
  }

  // Replace profile_interests cleanly
  await supabase.from("profile_interests").delete().eq("profile_id", user.id)
  if (data.interest_ids.length > 0) {
    const { error: intErr } = await supabase
      .from("profile_interests")
      .insert(data.interest_ids.map((interest_id) => ({ profile_id: user.id, interest_id })))
    if (intErr) {
      return { error: intErr.message }
    }
  }

  revalidatePath("/dashboard")
  revalidatePath("/profile")
  redirect("/dashboard")
}
