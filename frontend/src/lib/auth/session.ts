import { cache } from "react"
import { redirect } from "next/navigation"

import { createClient } from "@/lib/supabase/server"
import type { Database } from "@/types/database"

export type ProfileRow = Database["public"]["Tables"]["profiles"]["Row"]

export const getCurrentUser = cache(async () => {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  return user
})

export const requireAuthenticatedProfile = cache(async (): Promise<{
  userId: string
  email: string | undefined
  profile: ProfileRow
}> => {
  const supabase = await createClient()
  const { data: claimsData } = await supabase.auth.getClaims()
  const userId = claimsData?.claims?.sub

  if (!userId) {
    redirect("/login")
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", userId)
    .maybeSingle()

  if (!profile) {
    redirect("/onboarding")
  }

  if (!profile.onboarding_completed) {
    redirect("/onboarding")
  }

  const email =
    typeof claimsData.claims.email === "string" ? claimsData.claims.email : undefined

  return {
    userId,
    email,
    profile,
  }
})
