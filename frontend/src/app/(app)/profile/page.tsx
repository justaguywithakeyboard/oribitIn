import { Suspense } from "react"
import type { Metadata } from "next"

import { ProfileEditor } from "@/components/profiles/profile-editor"
import { Skeleton } from "@/components/ui/skeleton"
import { requireAuthenticatedProfile } from "@/lib/auth/session"
import { createClient } from "@/lib/supabase/server"

export const metadata: Metadata = {
  title: "My Profile",
}

async function ProfilePageContent() {
  const { userId, profile } = await requireAuthenticatedProfile()
  const supabase = await createClient()

  const [
    { data: skillsCatalog },
    { data: interestsCatalog },
    { data: mySkills },
    { data: myInterests },
    { data: projects },
    { data: blockRows },
  ] = await Promise.all([
    supabase.from("skills_catalog").select("id, slug, name, category").order("name"),
    supabase.from("interests_catalog").select("id, slug, name").order("name"),
    supabase.from("profile_skills").select("skill_id, intent").eq("profile_id", userId),
    supabase.from("profile_interests").select("interest_id").eq("profile_id", userId),
    supabase
      .from("profile_projects")
      .select("*")
      .eq("profile_id", userId)
      .order("created_at", { ascending: false }),
    supabase.from("user_blocks").select("blocked_id").eq("blocker_id", userId),
  ])

  const blockedIds = (blockRows ?? []).map((b) => b.blocked_id)
  const { data: blockedProfiles } =
    blockedIds.length > 0
      ? await supabase
          .from("profiles")
          .select("id, username, full_name, avatar_url")
          .in("id", blockedIds)
      : { data: [] }

  const initialSkills = {
    has: (mySkills ?? []).filter((s) => s.intent === "has").map((s) => s.skill_id),
    teach: (mySkills ?? []).filter((s) => s.intent === "teach").map((s) => s.skill_id),
    learn: (mySkills ?? []).filter((s) => s.intent === "learn").map((s) => s.skill_id),
  }

  return (
    <ProfileEditor
      profile={profile}
      skillsCatalog={skillsCatalog ?? []}
      interestsCatalog={interestsCatalog ?? []}
      initialSkills={initialSkills}
      initialInterestIds={(myInterests ?? []).map((i) => i.interest_id)}
      projects={projects ?? []}
      blockedUsers={blockedProfiles ?? []}
    />
  )
}

export default function ProfilePage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
      <ProfilePageContent />
    </Suspense>
  )
}
