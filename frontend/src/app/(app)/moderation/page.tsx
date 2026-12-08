import { Suspense } from "react"
import type { Metadata } from "next"
import { redirect } from "next/navigation"

import {
  ModerationQueue,
  type EnrichedReport,
} from "@/components/moderation/moderation-queue"
import { Skeleton } from "@/components/ui/skeleton"
import { requireAuthenticatedProfile } from "@/lib/auth/session"
import { createClient } from "@/lib/supabase/server"

export const metadata: Metadata = {
  title: "Moderation Queue",
}

async function ModerationContent() {
  const [{ profile }, supabase] = await Promise.all([
    requireAuthenticatedProfile(),
    createClient(),
  ])

  if (profile.role !== "moderator" && profile.role !== "admin") {
    redirect("/dashboard")
  }

  const { data: reports } = await supabase
    .from("content_reports")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(100)

  const profileIds = Array.from(
    new Set(
      (reports ?? []).flatMap((r) =>
        [r.reporter_id, r.reported_user_id].filter((id): id is string => Boolean(id))
      )
    )
  )

  const { data: profiles } =
    profileIds.length > 0
      ? await supabase.from("profiles").select("id, full_name").in("id", profileIds)
      : { data: [] }

  const nameMap = new Map((profiles ?? []).map((p) => [p.id, p.full_name]))

  const enriched: EnrichedReport[] = (reports ?? []).map((r) => ({
    ...r,
    reporter_name: nameMap.get(r.reporter_id) ?? "Student",
    reported_user_name: r.reported_user_id ? nameMap.get(r.reported_user_id) ?? null : null,
  }))

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Safety &amp; Moderation</h1>
        <p className="text-sm text-muted-foreground">
          Review reported content, anonymous post audits, and user safety flags.
        </p>
      </div>
      <ModerationQueue reports={enriched} />
    </div>
  )
}

export default function ModerationPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
      <ModerationContent />
    </Suspense>
  )
}
