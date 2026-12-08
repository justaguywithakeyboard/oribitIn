import type { MatchProfile, SkillEntry } from "@/lib/matching/types"
import { createClient } from "@/lib/supabase/server"
import type { Database } from "@/types/database"

type ProfileRow = Database["public"]["Tables"]["profiles"]["Row"]

export async function getBlockedUserIds(viewerId: string): Promise<Set<string>> {
  const supabase = await createClient()
  const { data } = await supabase
    .from("user_blocks")
    .select("blocker_id, blocked_id")
    .or(`blocker_id.eq.${viewerId},blocked_id.eq.${viewerId}`)

  const set = new Set<string>()
  for (const row of data ?? []) {
    if (row.blocker_id !== viewerId) set.add(row.blocker_id)
    if (row.blocked_id !== viewerId) set.add(row.blocked_id)
  }
  return set
}

export async function enrichProfiles(rows: ProfileRow[]): Promise<MatchProfile[]> {
  if (rows.length === 0) return []
  const ids = rows.map((r) => r.id)
  const supabase = await createClient()

  const [
    { data: skillRows },
    { data: skillsCatalog },
    { data: interestRows },
    { data: interestsCatalog },
    { data: projectRows },
    { data: connectionRows },
  ] = await Promise.all([
    supabase
      .from("profile_skills")
      .select("profile_id, skill_id, intent, proficiency")
      .in("profile_id", ids),
    supabase.from("skills_catalog").select("id, slug, name, category"),
    supabase
      .from("profile_interests")
      .select("profile_id, interest_id")
      .in("profile_id", ids),
    supabase.from("interests_catalog").select("id, slug, name"),
    supabase.from("profile_projects").select("profile_id").in("profile_id", ids),
    supabase
      .from("mentorship_connections")
      .select("mentor_id")
      .in("mentor_id", ids)
      .eq("status", "active"),
  ])

  const skillMap = new Map((skillsCatalog ?? []).map((s) => [s.id, s]))
  const interestMap = new Map((interestsCatalog ?? []).map((i) => [i.id, i]))

  const skillsByProfile = new Map<string, SkillEntry[]>()
  for (const sr of skillRows ?? []) {
    const meta = skillMap.get(sr.skill_id)
    if (!meta) continue
    const list = skillsByProfile.get(sr.profile_id) ?? []
    list.push({
      id: meta.id,
      slug: meta.slug,
      name: meta.name,
      category: meta.category,
      intent: sr.intent,
      proficiency: sr.proficiency,
    })
    skillsByProfile.set(sr.profile_id, list)
  }

  const interestsByProfile = new Map<string, Array<{ id: string; slug: string; name: string }>>()
  for (const ir of interestRows ?? []) {
    const meta = interestMap.get(ir.interest_id)
    if (!meta) continue
    const list = interestsByProfile.get(ir.profile_id) ?? []
    list.push({ id: meta.id, slug: meta.slug, name: meta.name })
    interestsByProfile.set(ir.profile_id, list)
  }

  const projectCountByProfile = new Map<string, number>()
  for (const pr of projectRows ?? []) {
    projectCountByProfile.set(pr.profile_id, (projectCountByProfile.get(pr.profile_id) ?? 0) + 1)
  }

  const menteeCountByProfile = new Map<string, number>()
  for (const cr of connectionRows ?? []) {
    menteeCountByProfile.set(cr.mentor_id, (menteeCountByProfile.get(cr.mentor_id) ?? 0) + 1)
  }

  return rows.map((row) => ({
    id: row.id,
    username: row.username,
    full_name: row.full_name,
    avatar_url: row.avatar_url,
    headline: row.headline,
    degree_program: row.degree_program,
    department: row.department,
    academic_year: row.academic_year,
    semester: row.semester,
    is_mentor: row.is_mentor,
    mentor_capacity: row.mentor_capacity,
    mentor_headline: row.mentor_headline,
    availability_note: row.availability_note,
    visibility: row.visibility,
    skills: skillsByProfile.get(row.id) ?? [],
    interests: interestsByProfile.get(row.id) ?? [],
    project_count: projectCountByProfile.get(row.id) ?? 0,
    active_mentee_count: menteeCountByProfile.get(row.id) ?? 0,
  }))
}

export async function getProfileByUsername(username: string) {
  const supabase = await createClient()
  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("username", username)
    .maybeSingle()

  if (!profile) return null

  const [enrichedList, { data: projects }] = await Promise.all([
    enrichProfiles([profile]),
    supabase
      .from("profile_projects")
      .select("*")
      .eq("profile_id", profile.id)
      .order("highlight", { ascending: false })
      .order("created_at", { ascending: false }),
  ])

  return {
    raw: profile,
    enriched: enrichedList[0],
    projects: projects ?? [],
  }
}
