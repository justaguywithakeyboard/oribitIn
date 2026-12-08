import { Suspense } from "react"
import type { Metadata } from "next"
import Link from "next/link"
import { ArrowRightIcon, PlusIcon, UserPlusIcon, UsersIcon } from "lucide-react"

import { teamupSearchParamsCache } from "@/app/(app)/teamup/search-params"
import { MatchReasons } from "@/components/profiles/match-reasons"
import { MessageUserButton } from "@/components/profiles/message-user-button"
import { TeamUpFilters } from "@/components/teamup/teamup-filters"
import { TeammateListingDialog } from "@/components/teamup/teammate-listing-dialog"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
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
import { scoreTeamMatch } from "@/lib/matching/team-matcher"
import type { MatchTeam } from "@/lib/matching/types"
import { createClient } from "@/lib/supabase/server"
import { getInitials } from "@/lib/utils"
import type { TeamCategory } from "@/types/database"

export const metadata: Metadata = {
  title: "TeamUp — Find Your Team",
}

async function TeamUpContent({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const params = await teamupSearchParamsCache.parse(searchParams)
  const [{ userId, profile: viewerRaw }, supabase] = await Promise.all([
    requireAuthenticatedProfile(),
    createClient(),
  ])

  const catFilter =
    params.category !== "all" ? ([params.category] as TeamCategory[]) : null

  const [
    blockedIds,
    { data: skillsCatalog },
    { data: teamRpcRows },
    { data: listingRpcRows },
    { data: myMemberships },
    { data: myApplications },
    { data: myListing },
  ] = await Promise.all([
    getBlockedUserIds(userId),
    supabase.from("skills_catalog").select("name").order("name"),
    supabase.rpc("search_teams", {
      p_search: params.q || null,
      p_categories: catFilter,
      p_skills: params.skill !== "all" ? [params.skill] : null,
      p_only_open: params.openOnly,
      p_limit: 36,
      p_offset: 0,
    }),
    supabase.rpc("search_teammate_listings", {
      p_search: params.q || null,
      p_categories: catFilter,
      p_skills: params.skill !== "all" ? [params.skill] : null,
      p_limit: 36,
      p_offset: 0,
    }),
    supabase.from("team_members").select("team_id, role_title, is_leader").eq("profile_id", userId),
    supabase
      .from("team_join_requests")
      .select("id, team_id, status, desired_role, created_at")
      .eq("applicant_id", userId)
      .order("created_at", { ascending: false }),
    supabase
      .from("teammate_listings")
      .select("*")
      .eq("profile_id", userId)
      .maybeSingle(),
  ])

  const [viewerEnrichedList] = await Promise.all([enrichProfiles([viewerRaw])])
  const viewer = viewerEnrichedList[0]
  const joinedTeamIds = new Set((myMemberships ?? []).map((m) => m.team_id))

  const mappedTeams: MatchTeam[] = (teamRpcRows ?? []).map((t) => ({
    id: t.id,
    leader_id: t.leader_id,
    title: t.title,
    slug: t.slug,
    description: t.description,
    category: t.category,
    required_skills: t.required_skills,
    preferred_experience: t.preferred_experience,
    open_roles: Array.isArray(t.open_roles) ? (t.open_roles as MatchTeam["open_roles"]) : [],
    max_members: t.max_members,
    member_count: Number(t.member_count ?? 1),
    recruitment_status: t.recruitment_status,
    target_years: t.target_years,
    cross_department_open: t.cross_department_open,
    event_deadline: t.event_deadline,
  }))

  const teamCards = mappedTeams
    .filter((t) => !blockedIds.has(t.leader_id))
    .map((team) => ({
      team,
      match: scoreTeamMatch(viewer, team, { joinedTeamIds, blockedUserIds: blockedIds }),
    }))
    .sort((a, b) => (b.match?.score ?? 0) - (a.match?.score ?? 0))

  // Load profiles for teammate listings
  const listingProfileIds = Array.from(new Set((listingRpcRows ?? []).map((l) => l.profile_id)))
  const { data: listingProfiles } =
    listingProfileIds.length > 0
      ? await supabase
          .from("profiles")
          .select("id, username, full_name, avatar_url, department, academic_year, degree_program")
          .in("id", listingProfileIds)
      : { data: [] }

  const profileById = new Map((listingProfiles ?? []).map((p) => [p.id, p]))

  // Load My Teams details
  const myTeamIds = Array.from(
    new Set([
      ...(myMemberships ?? []).map((m) => m.team_id),
      ...(myApplications ?? []).map((a) => a.team_id),
    ])
  )
  const { data: myTeamDetails } =
    myTeamIds.length > 0
      ? await supabase.from("teams").select("id, title, category, recruitment_status").in("id", myTeamIds)
      : { data: [] }

  const myTeamMap = new Map((myTeamDetails ?? []).map((t) => [t.id, t]))
  const skillNames = (skillsCatalog ?? []).map((s) => s.name)
  const defaultTab =
    params.tab === "teammates" || params.tab === "mine" ? params.tab : "teams"

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">TeamUp — Find Your Team</h1>
          <p className="text-sm text-muted-foreground">
            Form hackathon squads, CP groups, hardware/software teams, or post your teammate listing.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <TeammateListingDialog existing={myListing} skillNames={skillNames} />
          <Button size="sm" render={<Link href="/teamup/new" />} nativeButton={false}>
            <PlusIcon data-icon="inline-start" />
            Create Team
          </Button>
        </div>
      </div>

      <TeamUpFilters skills={skillsCatalog ?? []} />

      <Tabs defaultValue={defaultTab}>
        <TabsList>
          <TabsTrigger value="teams">Team Opportunities ({teamCards.length})</TabsTrigger>
          <TabsTrigger value="teammates">
            Looking for Teammates ({listingRpcRows?.length ?? 0})
          </TabsTrigger>
          <TabsTrigger value="mine">My Teams &amp; Requests ({myMemberships?.length ?? 0})</TabsTrigger>
        </TabsList>

        <TabsContent value="teams" className="pt-4">
          {teamCards.length === 0 ? (
            <Empty>
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <UsersIcon />
                </EmptyMedia>
                <EmptyTitle>No team opportunities match your filters</EmptyTitle>
                <EmptyDescription>
                  Start a new team or clear filters to explore all PESCE squads.
                </EmptyDescription>
              </EmptyHeader>
              <EmptyContent>
                <Button render={<Link href="/teamup/new" />} nativeButton={false}>
                  Create Team Opportunity
                </Button>
              </EmptyContent>
            </Empty>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {teamCards.map(({ team, match }) => (
                <Card key={team.id} className="flex h-full flex-col">
                  <CardHeader>
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="secondary">{team.category.replace(/_/g, " ")}</Badge>
                      <Badge variant={team.recruitment_status === "open" ? "default" : "outline"}>
                        {team.member_count}/{team.max_members} · {team.recruitment_status}
                      </Badge>
                    </div>
                    <CardTitle className="text-base">
                      <Link href={`/teamup/${team.id}`} className="hover:underline">
                        {team.title}
                      </Link>
                    </CardTitle>
                    <CardDescription className="line-clamp-2">{team.description}</CardDescription>
                  </CardHeader>
                  <CardContent className="flex flex-1 flex-col gap-3">
                    <div className="flex flex-wrap gap-1.5">
                      {team.required_skills.slice(0, 4).map((skill) => (
                        <Badge key={skill} variant="outline">
                          {skill}
                        </Badge>
                      ))}
                    </div>
                    {match && match.reasons.length > 0 && (
                      <MatchReasons reasons={match.reasons} max={2} />
                    )}
                  </CardContent>
                  <CardFooter className="justify-between gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      render={<Link href={`/teamup/${team.id}`} />}
                      nativeButton={false}
                    >
                      View Details
                      <ArrowRightIcon data-icon="inline-end" />
                    </Button>
                    {joinedTeamIds.has(team.id) && <Badge variant="secondary">Member</Badge>}
                  </CardFooter>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="teammates" className="pt-4">
          {(listingRpcRows ?? []).length === 0 ? (
            <Empty>
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <UserPlusIcon />
                </EmptyMedia>
                <EmptyTitle>No teammate listings yet</EmptyTitle>
                <EmptyDescription>
                  Looking for a squad? Post your skills and preferred team type.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {(listingRpcRows ?? []).map((listing) => {
                const owner = profileById.get(listing.profile_id)
                return (
                  <Card key={listing.id} className="flex h-full flex-col">
                    <CardHeader className="flex flex-row items-start gap-3">
                      <Avatar className="size-10">
                        <AvatarImage src={owner?.avatar_url ?? undefined} alt={owner?.full_name ?? "Student"} />
                        <AvatarFallback>{getInitials(owner?.full_name)}</AvatarFallback>
                      </Avatar>
                      <div className="min-w-0 flex-1">
                        <CardTitle className="truncate text-base">
                          <Link href={`/u/${owner?.username ?? ""}`} className="hover:underline">
                            {owner?.full_name ?? "PESCE Student"}
                          </Link>
                        </CardTitle>
                        <CardDescription>
                          {owner?.department} · Year {owner?.academic_year}
                        </CardDescription>
                      </div>
                    </CardHeader>
                    <CardContent className="flex flex-1 flex-col gap-3">
                      <p className="text-sm font-medium">{listing.headline}</p>
                      <p className="line-clamp-3 text-sm text-muted-foreground">{listing.bio}</p>
                      <div className="flex flex-wrap gap-1.5">
                        {listing.skills.slice(0, 5).map((s) => (
                          <Badge key={s} variant="secondary">
                            {s}
                          </Badge>
                        ))}
                      </div>
                      {listing.availability && (
                        <p className="text-xs text-muted-foreground">
                          Availability: {listing.availability}
                        </p>
                      )}
                    </CardContent>
                    <CardFooter className="justify-between gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        render={<Link href={`/u/${owner?.username ?? ""}`} />}
                        nativeButton={false}
                      >
                        Profile
                      </Button>
                      {listing.profile_id !== userId && (
                        <MessageUserButton targetUserId={listing.profile_id} />
                      )}
                    </CardFooter>
                  </Card>
                )
              })}
            </div>
          )}
        </TabsContent>

        <TabsContent value="mine" className="grid gap-6 pt-4 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Your Teams ({myMemberships?.length ?? 0})</CardTitle>
              <CardDescription>Teams you lead or have joined.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-2.5">
              {(myMemberships ?? []).length === 0 ? (
                <p className="text-sm text-muted-foreground">You are not part of any team yet.</p>
              ) : (
                (myMemberships ?? []).map((m) => {
                  const t = myTeamMap.get(m.team_id)
                  return (
                    <Link
                      key={m.team_id}
                      href={`/teamup/${m.team_id}`}
                      className="flex items-center justify-between gap-2 rounded-lg border p-3 hover:bg-muted/40"
                    >
                      <div>
                        <p className="text-sm font-medium">{t?.title ?? "Team"}</p>
                        <p className="text-xs text-muted-foreground">
                          {m.is_leader ? "Team Lead" : m.role_title}
                        </p>
                      </div>
                      <Badge variant="outline">{t?.recruitment_status ?? "open"}</Badge>
                    </Link>
                  )
                })
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Your Join Applications ({myApplications?.length ?? 0})</CardTitle>
              <CardDescription>Status of teams you applied to.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-2.5">
              {(myApplications ?? []).length === 0 ? (
                <p className="text-sm text-muted-foreground">No join requests sent yet.</p>
              ) : (
                (myApplications ?? []).map((a) => {
                  const t = myTeamMap.get(a.team_id)
                  return (
                    <Link
                      key={a.id}
                      href={`/teamup/${a.team_id}`}
                      className="flex items-center justify-between gap-2 rounded-lg border p-3 hover:bg-muted/40"
                    >
                      <div>
                        <p className="text-sm font-medium">{t?.title ?? "Team"}</p>
                        {a.desired_role && (
                          <p className="text-xs text-muted-foreground">Role: {a.desired_role}</p>
                        )}
                      </div>
                      <Badge variant={a.status === "accepted" ? "default" : "secondary"}>
                        {a.status}
                      </Badge>
                    </Link>
                  )
                })
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}

export default function TeamUpPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
      <TeamUpContent searchParams={searchParams} />
    </Suspense>
  )
}
