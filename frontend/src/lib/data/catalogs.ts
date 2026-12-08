import { cacheLife, cacheTag } from "next/cache"
import { createClient } from "@supabase/supabase-js"

import type { Database } from "@/types/database"

export type CachedSkill = Pick<
  Database["public"]["Tables"]["skills_catalog"]["Row"],
  "id" | "slug" | "name" | "category"
>

export type CachedInterest = Pick<
  Database["public"]["Tables"]["interests_catalog"]["Row"],
  "id" | "slug" | "name"
>

function createPublicClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!url || !anonKey) {
    return null
  }
  return createClient<Database>(url, anonKey)
}

export async function getSkillsCatalog(): Promise<CachedSkill[]> {
  "use cache"
  cacheLife("hours")
  cacheTag("catalogs", "skills-catalog")

  const supabase = createPublicClient()
  if (!supabase) return []

  const { data } = await supabase
    .from("skills_catalog")
    .select("id, slug, name, category")
    .order("name")

  return data ?? []
}

export async function getInterestsCatalog(): Promise<CachedInterest[]> {
  "use cache"
  cacheLife("hours")
  cacheTag("catalogs", "interests-catalog")

  const supabase = createPublicClient()
  if (!supabase) return []

  const { data } = await supabase
    .from("interests_catalog")
    .select("id, slug, name")
    .order("name")

  return data ?? []
}
