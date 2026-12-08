import { Suspense } from "react"
import type { Metadata } from "next"
import Link from "next/link"
import { CompassIcon } from "lucide-react"

import {
  discoverFilterSchema,
  discoverSearchParamsCache,
} from "@/app/(app)/discover/search-params"
import { DiscoverFilters } from "@/components/discover/discover-filters"
import { MessageUserButton } from "@/components/profiles/message-user-button"
import { ProfileCard } from "@/components/profiles/profile-card"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { Skeleton } from "@/components/ui/skeleton"
import { requireAuthenticatedProfile } from "@/lib/auth/session"
import { enrichProfiles, getBlockedUserIds } from "@/lib/data/profiles"
import { scorePeerMatch } from "@/lib/matching/peer-matcher"
import { createClient } from "@/lib/supabase/server"
import type { Database } from "@/types/database"

export const metadata: Metadata = {
  title: "Discover Students",
}

type ProfileRow = Database["public"]["Tables"]["profiles"]["Row"]

async function DiscoverContent({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const parsedRaw = await discoverSearchParamsCache.parse(searchParams)
  const filters = discoverFilterSchema.parse(parsedRaw)

  const [{ userId, profile: viewerRaw }, supabase] = await Promise.all([
    requireAuthenticatedProfile(),
    createClient(),
  ])

  const parsedYear =
    filters.year !== "all" && /^[1-4]$/.test(filters.year) ? [Number(filters.year)] : null

  const [{ data: skillsCatalog }, { data: rpcRows }, blockedIds] = await Promise.all([
    supabase.from("skills_catalog").select("slug, name").order("name"),
    supabase.rpc("search_profiles", {
      p_search: filters.q || null,
      p_departments: filters.dept !== "all" ? [filters.dept] : null,
      p_years: parsedYear,
      p_skill_slugs: filters.skill !== "all" ? [filters.skill] : null,
      p_only_mentors: filters.mentorsOnly,
      p_limit: 36,
      p_offset: 0,
    }),
    getBlockedUserIds(userId),
  ])

  const ids = (rpcRows ?? []).map((r) => r.id)
  const { data: fullCandidateRows } =
    ids.length > 0
      ? await supabase.from("profiles").select("*").in("id", ids)
      : { data: [] as ProfileRow[] }

  const [viewerEnriched, enrichedCandidates] = await Promise.all([
    enrichProfiles([viewerRaw]),
    enrichProfiles(fullCandidateRows ?? []),
  ])

  const viewer = viewerEnriched[0]
  const scored = enrichedCandidates
    .map((candidate) => scorePeerMatch(viewer, candidate, blockedIds))
    .filter((m): m is NonNullable<typeof m> => m !== null)
    .sort((a, b) => b.score - a.score)

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold tracking-tight">Discover PESCE Students</h1>
        <p className="text-sm text-muted-foreground">
          Find peers, mentors, and collaborators across departments and academic years.
        </p>
      </div>

      <DiscoverFilters skills={skillsCatalog ?? []} />

      {scored.length === 0 ? (
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <CompassIcon />
            </EmptyMedia>
            <EmptyTitle>No matching students found</EmptyTitle>
            <EmptyDescription>
              Try clearing a department, year, or skill filter to broaden your search.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button variant="outline" render={<Link href="/discover" />} nativeButton={false}>
              Reset Filters
            </Button>
          </EmptyContent>
        </Empty>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {scored.map((match) => (
            <ProfileCard
              key={match.item.id}
              profile={match.item}
              reasons={match.reasons}
              actionSlot={<MessageUserButton targetUserId={match.item.id} variant="ghost" />}
            />
          ))}
        </div>
      )}
    </div>
  )
}

export default function DiscoverPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
      <DiscoverContent searchParams={searchParams} />
    </Suspense>
  )
}
