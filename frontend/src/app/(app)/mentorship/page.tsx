import { Suspense } from "react"
import type { Metadata } from "next"
import Link from "next/link"
import { GraduationCapIcon } from "lucide-react"

import { mentorshipSearchParamsCache } from "@/app/(app)/mentorship/search-params"
import { MentorFilters } from "@/components/mentorship/mentor-filters"
import {
  MentorshipConnectionsPanel,
  MentorshipRequestsPanel,
  type ConnectionItem,
  type RequestItem,
} from "@/components/mentorship/mentorship-panels"
import { RequestMentorshipDialog } from "@/components/mentorship/request-mentorship-dialog"
import { ProfileCard } from "@/components/profiles/profile-card"
import { Badge } from "@/components/ui/badge"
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { requireAuthenticatedProfile } from "@/lib/auth/session"
import { enrichProfiles, getBlockedUserIds } from "@/lib/data/profiles"
import { rankMentorsForStudent } from "@/lib/matching/mentor-matcher"
import { createClient } from "@/lib/supabase/server"
import type { Database } from "@/types/database"

export const metadata: Metadata = {
  title: "Mentorship",
}

type ProfileRow = Database["public"]["Tables"]["profiles"]["Row"]

async function MentorshipContent({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const params = await mentorshipSearchParamsCache.parse(searchParams)
  const [{ userId, profile: viewerRaw }, supabase] = await Promise.all([
    requireAuthenticatedProfile(),
    createClient(),
  ])

  const parsedYear =
    params.year !== "all" && /^[1-4]$/.test(params.year) ? [Number(params.year)] : null

  const [
    blockedIds,
    { data: skillsCatalog },
    { data: mentorRpcRows },
    { data: requestRows },
    { data: connectionRows },
  ] = await Promise.all([
    getBlockedUserIds(userId),
    supabase.from("skills_catalog").select("slug, name").order("name"),
    supabase.rpc("search_profiles", {
      p_search: params.q || null,
      p_departments: params.dept !== "all" ? [params.dept] : null,
      p_years: parsedYear,
      p_skill_slugs: params.skill !== "all" ? [params.skill] : null,
      p_only_mentors: true,
      p_limit: 36,
      p_offset: 0,
    }),
    supabase
      .from("mentorship_requests")
      .select("*")
      .or(`mentee_id.eq.${userId},mentor_id.eq.${userId}`)
      .order("created_at", { ascending: false }),
    supabase
      .from("mentorship_connections")
      .select("*")
      .or(`mentor_id.eq.${userId},mentee_id.eq.${userId}`)
      .order("started_at", { ascending: false }),
  ])

  const mentorIds = (mentorRpcRows ?? []).map((r) => r.id)
  const relatedIds = new Set<string>(mentorIds)
  for (const r of requestRows ?? []) {
    relatedIds.add(r.mentee_id)
    relatedIds.add(r.mentor_id)
  }
  for (const c of connectionRows ?? []) {
    relatedIds.add(c.mentor_id)
    relatedIds.add(c.mentee_id)
  }
  if (params.mentor) relatedIds.add(params.mentor)

  const allNeededIds = Array.from(relatedIds)
  const { data: relatedProfiles } =
    allNeededIds.length > 0
      ? await supabase.from("profiles").select("*").in("id", allNeededIds)
      : { data: [] as ProfileRow[] }

  const profileById = new Map((relatedProfiles ?? []).map((p) => [p.id, p]))
  const mentorProfileRows = mentorIds
    .map((id) => profileById.get(id))
    .filter((p): p is ProfileRow => Boolean(p))

  const [viewerEnrichedList, enrichedMentors] = await Promise.all([
    enrichProfiles([viewerRaw]),
    enrichProfiles(mentorProfileRows),
  ])
  const viewer = viewerEnrichedList[0]

  const pendingOrActiveMentorIds = new Set<string>()
  const pendingSentToIds = new Set<string>()
  const activeMentorIds = new Set<string>()

  for (const r of requestRows ?? []) {
    if (r.mentee_id === userId && r.status === "pending") {
      pendingOrActiveMentorIds.add(r.mentor_id)
      pendingSentToIds.add(r.mentor_id)
    }
  }
  for (const c of connectionRows ?? []) {
    if (c.mentee_id === userId && c.status === "active") {
      pendingOrActiveMentorIds.add(c.mentor_id)
      activeMentorIds.add(c.mentor_id)
    }
  }

  // Note: We keep existing/pending mentors visible in filtered search with disabled button,
  // while ranking eligible mentors highest.
  const rankedEligible = rankMentorsForStudent(
    viewer,
    enrichedMentors,
    { blockedUserIds: blockedIds },
    36
  )

  const receivedRequests: RequestItem[] = (requestRows ?? [])
    .filter((r) => r.mentor_id === userId)
    .map((r) => {
      const other = profileById.get(r.mentee_id)
      return {
        id: r.id,
        message: r.message,
        topics: r.topics,
        status: r.status,
        response_note: r.response_note,
        created_at: r.created_at,
        otherUser: {
          id: r.mentee_id,
          username: other?.username ?? "student",
          full_name: other?.full_name ?? "PESCE Student",
          avatar_url: other?.avatar_url ?? null,
          department: other?.department ?? "PESCE",
          academic_year: other?.academic_year ?? 1,
        },
      }
    })

  const sentRequests: RequestItem[] = (requestRows ?? [])
    .filter((r) => r.mentee_id === userId)
    .map((r) => {
      const other = profileById.get(r.mentor_id)
      return {
        id: r.id,
        message: r.message,
        topics: r.topics,
        status: r.status,
        response_note: r.response_note,
        created_at: r.created_at,
        otherUser: {
          id: r.mentor_id,
          username: other?.username ?? "mentor",
          full_name: other?.full_name ?? "PESCE Mentor",
          avatar_url: other?.avatar_url ?? null,
          department: other?.department ?? "PESCE",
          academic_year: other?.academic_year ?? 1,
        },
      }
    })

  const connections: ConnectionItem[] = (connectionRows ?? []).map((c) => {
    const isMentor = c.mentor_id === userId
    const otherId = isMentor ? c.mentee_id : c.mentor_id
    const other = profileById.get(otherId)
    return {
      id: c.id,
      role: isMentor ? "mentor" : "mentee",
      focus_areas: c.focus_areas,
      status: c.status,
      started_at: c.started_at,
      ended_at: c.ended_at,
      otherUser: {
        id: otherId,
        username: other?.username ?? "student",
        full_name: other?.full_name ?? "PESCE Student",
        avatar_url: other?.avatar_url ?? null,
        department: other?.department ?? "PESCE",
        academic_year: other?.academic_year ?? 1,
      },
    }
  })

  const pendingIncomingCount = receivedRequests.filter((r) => r.status === "pending").length
  const activeConnCount = connections.filter((c) => c.status === "active").length
  const defaultTab =
    params.tab === "requests" || params.tab === "connections" ? params.tab : "find"

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Mentorship</h1>
          <p className="text-sm text-muted-foreground">
            Learn from PESCE seniors and skilled peers across any year or branch—or offer guidance yourself.
          </p>
        </div>
        <Button variant="outline" size="sm" render={<Link href="/profile" />} nativeButton={false}>
          {viewer.is_mentor ? "Manage Mentor Settings" : "Become a Mentor"}
        </Button>
      </div>

      <Tabs defaultValue={defaultTab}>
        <TabsList>
          <TabsTrigger value="find">Find Mentors</TabsTrigger>
          <TabsTrigger value="requests">
            Requests
            {pendingIncomingCount > 0 && (
              <Badge variant="default" className="ml-1.5 shrink-0 whitespace-nowrap px-1.5 py-0 text-[10px]">
                {pendingIncomingCount}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="connections">
            Connections ({activeConnCount})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="find" className="flex flex-col gap-5 pt-4">
          <MentorFilters skills={skillsCatalog ?? []} />

          {rankedEligible.length === 0 ? (
            <Empty>
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <GraduationCapIcon />
                </EmptyMedia>
                <EmptyTitle>No matching mentors found</EmptyTitle>
                <EmptyDescription>
                  Try adjusting your skill or department filters to see more PESCE mentors.
                </EmptyDescription>
              </EmptyHeader>
              <EmptyContent>
                <Button variant="outline" render={<Link href="/mentorship" />} nativeButton={false}>
                  Reset Filters
                </Button>
              </EmptyContent>
            </Empty>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {rankedEligible.map((match) => {
                const isPending = pendingSentToIds.has(match.item.id)
                const isActive = activeMentorIds.has(match.item.id)
                return (
                  <ProfileCard
                    key={match.item.id}
                    profile={match.item}
                    reasons={match.reasons}
                    actionSlot={
                      <RequestMentorshipDialog
                        mentor={match.item}
                        defaultOpen={params.mentor === match.item.id}
                        disabled={isPending || isActive}
                        disabledLabel={isActive ? "Active Mentor" : "Pending"}
                      />
                    }
                  />
                )
              })}
            </div>
          )}
        </TabsContent>

        <TabsContent value="requests" className="pt-4">
          <MentorshipRequestsPanel received={receivedRequests} sent={sentRequests} />
        </TabsContent>

        <TabsContent value="connections" className="pt-4">
          <MentorshipConnectionsPanel connections={connections} />
        </TabsContent>
      </Tabs>
    </div>
  )
}

export default function MentorshipPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
      <MentorshipContent searchParams={searchParams} />
    </Suspense>
  )
}
