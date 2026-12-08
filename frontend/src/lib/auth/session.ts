import { redirect } from "next/navigation"

import { createClient } from "@/lib/supabase/server"
import type { Database } from "@/types/database"

export type ProfileRow = Database["public"]["Tables"]["profiles"]["Row"]

export async function getCurrentUser() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  return user
}

export async function requireAuthenticatedProfile(): Promise<{
  userId: string
  email: string | undefined
  profile: ProfileRow
}> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect("/login")
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle()

  if (!profile) {
    redirect("/onboarding")
  }

  if (!profile.onboarding_completed) {
    redirect("/onboarding")
  }

  return {
    userId: user.id,
    email: user.email,
    profile,
  }
}
