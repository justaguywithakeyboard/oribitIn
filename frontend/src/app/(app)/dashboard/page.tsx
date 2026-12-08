import { Suspense } from "react"
import Link from "next/link"
import {
  ArrowRightIcon,
  BookOpenIcon,
  GraduationCapIcon,
  MessagesSquareIcon,
  SparklesIcon,
  UsersIcon,
} from "lucide-react"

import { MatchReasons } from "@/components/profiles/match-reasons"
import { MessageUserButton } from "@/components/profiles/message-user-button"
import { ProfileCard } from "@/components/profiles/profile-card"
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
import { requireAuthenticatedProfile } from "@/lib/auth/session"
import { enrichProfiles, getBlockedUserIds } from "@/lib/data/profiles"
import { rankPostsForStudent, rankResourcesForStudent } from "@/lib/matching/feed-matcher"
import { rankMentorsForStudent } from "@/lib/matching/mentor-matcher"
import { rankTeamsForStudent } from "@/lib/matching/team-matcher"
import type { MatchTeam } from "@/lib/matching/types"
import { createClient } from "@/lib/supabase/server"
import { formatYearLabel } from "@/lib/utils"

async function DashboardContent() {
  const [{ userId, profile: viewerRaw }, supabase] = await Promise.all([
    requireAuthenticatedProfile(),
    createClient(),
  ])

  const [
    blockedIds,
    { data: candidateRows },
    { data: pendingMentorReqs },
    { data: activeMentorships },
    { data: teamRows },
    { data: myTeamMemberships },
    { data: postRows },
    { data: resourceRows },
    { count: unreadNotifications },
  ] = await Promise.all([
    getBlockedUserIds(userId),
    supabase
      .from("profiles")
      .select("*")
      .eq("onboarding_completed", true)
      .eq("visibility", "campus")
      .neq("id", userId)
      .limit(40),
    supabase
      .from("mentorship_requests")
      .select("id, mentor_id, mentee_id, status")
      .or(`mentor_id.eq.${userId},mentee_id.eq.${userId}`)
      .eq("status", "pending"),
    supabase
      .from("mentorship_connections")
      .select("id, mentor_id, mentee_id")
      .or(`mentor_id.eq.${userId},mentee_id.eq.${userId}`)
      .eq("status", "active"),
    supabase
      .from("teams")
      .select("*")
      .eq("recruitment_status", "open")
      .order("created_at", { ascending: false })
      .limit(24),
    supabase.from("team_members").select("team_id").eq("profile_id", userId),
    supabase.rpc("get_community_posts", { p_sort: "top", p_limit: 12, p_offset: 0 }),
    supabase
      .from("learning_resources")
      .select("id, title, resource_type, category, tags, department_relevance, bookmarks_count, created_at")
      .eq("is_hidden", false)
      .order("bookmarks_count", { ascending: false })
      .limit(12),
    supabase
      .from("notifications")
      .select("*", { count: "exact", head: true })
      .eq("recipient_id", userId)
      .eq("is_read", false),
  ])

  const [viewerEnrichedList, candidateEnriched] = await Promise.all([
    enrichProfiles([viewerRaw]),
    enrichProfiles(candidateRows ?? []),
  ])
  const viewer = viewerEnrichedList[0]

  const existingOrPendingMentorIds = new Set<string>()
  let incomingRequestsCount = 0
  for (const req of pendingMentorReqs ?? []) {
    if (req.mentee_id === userId) existingOrPendingMentorIds.add(req.mentor_id)
    if (req.mentor_id === userId) incomingRequestsCount += 1
  }
  for (const conn of activeMentorships ?? []) {
    if (conn.mentee_id === userId) existingOrPendingMentorIds.add(conn.mentor_id)
  }

  const mentorMatches = rankMentorsForStudent(
    viewer,
    candidateEnriched,
    { blockedUserIds: blockedIds, existingOrPendingMentorIds },
    3
  )

  const teamIds = (teamRows ?? []).map((t) => t.id)
  const { data: teamMemberCounts } =
    teamIds.length > 0
      ? await supabase.from("team_members").select("team_id").in("team_id", teamIds)
      : { data: [] }

  const countMap = new Map<string, number>()
  for (const tm of teamMemberCounts ?? []) {
    countMap.set(tm.team_id, (countMap.get(tm.team_id) ?? 0) + 1)
  }

  const matchTeams: MatchTeam[] = (teamRows ?? []).map((t) => ({
    id: t.id,
    leader_id: t.leader_id,
    title: t.title,
    slug: t.slug,
    description: t.description,
    category: t.category,
    required_skills: t.required_skills,
    preferred_experience: t.preferred_experience,
    open_roles: Array.isArray(t.open_roles)
      ? (t.open_roles as MatchTeam["open_roles"])
      : [],
    max_members: t.max_members,
    member_count: countMap.get(t.id) ?? 1,
    recruitment_status: t.recruitment_status,
    target_years: t.target_years,
    cross_department_open: t.cross_department_open,
    event_deadline: t.event_deadline,
  }))

  const joinedTeamIds = new Set((myTeamMemberships ?? []).map((m) => m.team_id))
  const teamMatches = rankTeamsForStudent(
    viewer,
    matchTeams,
    { joinedTeamIds, blockedUserIds: blockedIds },
    3
  )

  const topPosts = rankPostsForStudent(
    viewer,
    (postRows ?? []).map((p) => ({
      id: p.id,
      title: p.title,
      category: p.category,
      tags: p.tags,
      upvotes_count: p.upvotes_count,
      comments_count: p.comments_count,
      created_at: p.created_at,
    })),
    3
  )

  const topResources = rankResourcesForStudent(viewer, resourceRows ?? [], 3)

  return (
    <div className="flex flex-col gap-8">
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Badge variant="secondary">
              {viewer.degree_program} · {viewer.department} · {formatYearLabel(viewer.academic_year)} (Sem{" "}
              {viewer.semester})
            </Badge>
            <div className="flex flex-wrap gap-2">
              {viewer.is_mentor && <Badge>Mentor Active</Badge>}
              {incomingRequestsCount > 0 && (
                <Badge variant="destructive">
                  {incomingRequestsCount} Pending Mentorship Request{incomingRequestsCount === 1 ? "" : "s"}
                </Badge>
              )}
              {(unreadNotifications ?? 0) > 0 && (
                <Badge variant="outline">{unreadNotifications} Unread Updates</Badge>
              )}
            </div>
          </div>
          <CardTitle className="text-2xl">Welcome back, {viewer.full_name}</CardTitle>
          <CardDescription>
            Personalized PESCE Mandya recommendations based on your skills, learning goals, and interests.
          </CardDescription>
        </CardHeader>
        <CardFooter className="flex flex-wrap gap-2">
          <Button render={<Link href="/mentorship" />} nativeButton={false}>
            <GraduationCapIcon data-icon="inline-start" />
            Explore Mentors
          </Button>
          <Button variant="outline" render={<Link href="/teamup" />} nativeButton={false}>
            <UsersIcon data-icon="inline-start" />
            Browse TeamUp
          </Button>
          <Button variant="outline" render={<Link href="/discover" />} nativeButton={false}>
            Discover Peers
          </Button>
          <Button variant="ghost" render={<Link href="/profile" />} nativeButton={false}>
            Update Skills &amp; Goals
          </Button>
        </CardFooter>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader>
            <CardDescription>Active Mentorships</CardDescription>
            <CardTitle className="text-2xl">{activeMentorships?.length ?? 0}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Pending Mentor Requests</CardDescription>
            <CardTitle className="text-2xl">{pendingMentorReqs?.length ?? 0}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Your Teams</CardDescription>
            <CardTitle className="text-2xl">{myTeamMemberships?.length ?? 0}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Unread Notifications</CardDescription>
            <CardTitle className="text-2xl">{unreadNotifications ?? 0}</CardTitle>
          </CardHeader>
        </Card>
      </div>

      {/* Recommended Mentors */}
      <section className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-semibold">
              <SparklesIcon className="size-5 text-primary" />
              Recommended Mentors for You
            </h2>
            <p className="text-sm text-muted-foreground">
              Matched rule-by-rule against your learning goals and shared interests.
            </p>
          </div>
          <Button variant="ghost" size="sm" render={<Link href="/mentorship" />} nativeButton={false}>
            All Mentors
            <ArrowRightIcon data-icon="inline-end" />
          </Button>
        </div>

        {mentorMatches.length === 0 ? (
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <GraduationCapIcon />
              </EmptyMedia>
              <EmptyTitle>No mentor recommendations yet</EmptyTitle>
              <EmptyDescription>
                Add skills to &ldquo;Want to Learn&rdquo; on your profile to match with PESCE mentors.
              </EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <Button variant="outline" render={<Link href="/profile" />} nativeButton={false}>
                Update Learning Goals
              </Button>
            </EmptyContent>
          </Empty>
        ) : (
          <div className="grid gap-4 md:grid-cols-3">
            {mentorMatches.map((match) => (
              <ProfileCard
                key={match.item.id}
                profile={match.item}
                reasons={match.reasons}
                actionSlot={<MessageUserButton targetUserId={match.item.id} variant="ghost" />}
              />
            ))}
          </div>
        )}
      </section>

      {/* Recommended Teams */}
      <section className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-semibold">
              <UsersIcon className="size-5 text-primary" />
              TeamUp Opportunities That Fit You
            </h2>
            <p className="text-sm text-muted-foreground">
              Open squads needing your skills or matching your project interests.
            </p>
          </div>
          <Button variant="ghost" size="sm" render={<Link href="/teamup" />} nativeButton={false}>
            Browse TeamUp
            <ArrowRightIcon data-icon="inline-end" />
          </Button>
        </div>

        {teamMatches.length === 0 ? (
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <UsersIcon />
              </EmptyMedia>
              <EmptyTitle>No open team matches yet</EmptyTitle>
              <EmptyDescription>
                Create a new team opportunity or list yourself under Looking for Teammates.
              </EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <Button render={<Link href="/teamup/new" />} nativeButton={false}>
                Create Team Opportunity
              </Button>
            </EmptyContent>
          </Empty>
        ) : (
          <div className="grid gap-4 md:grid-cols-3">
            {teamMatches.map(({ item: team, reasons }) => (
              <Card key={team.id} className="flex h-full flex-col">
                <CardHeader>
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="secondary">{team.category.replace(/_/g, " ")}</Badge>
                    <span className="text-xs text-muted-foreground">
                      {team.member_count}/{team.max_members} members
                    </span>
                  </div>
                  <CardTitle className="text-base">{team.title}</CardTitle>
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
                  <MatchReasons reasons={reasons} max={2} />
                </CardContent>
                <CardFooter>
                  <Button
                    variant="outline"
                    size="sm"
                    render={<Link href={`/teamup/${team.id}`} />}
                    nativeButton={false}
                  >
                    View Team
                    <ArrowRightIcon data-icon="inline-end" />
                  </Button>
                </CardFooter>
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* Community & Resources Digest */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <div>
              <CardTitle className="flex items-center gap-2 text-base">
                <MessagesSquareIcon className="size-4" />
                Relevant Community Discussions
              </CardTitle>
              <CardDescription>Topics aligned with your interests &amp; department.</CardDescription>
            </div>
            <Button variant="ghost" size="xs" render={<Link href="/community" />} nativeButton={false}>
              View All
            </Button>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {topPosts.length === 0 ? (
              <p className="text-sm text-muted-foreground">No community discussions yet.</p>
            ) : (
              topPosts.map(({ item: post, reasons }) => (
                <Link
                  key={post.id}
                  href={`/community/${post.id}`}
                  className="flex flex-col gap-1.5 rounded-lg border p-3 transition-colors hover:bg-muted/40"
                >
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="secondary">{post.category.replace(/_/g, " ")}</Badge>
                    <span className="text-xs text-muted-foreground">
                      {post.upvotes_count} upvotes · {post.comments_count} replies
                    </span>
                  </div>
                  <p className="text-sm font-medium">{post.title}</p>
                  {reasons[0] && (
                    <span className="text-xs text-muted-foreground">{reasons[0].label}</span>
                  )}
                </Link>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <div>
              <CardTitle className="flex items-center gap-2 text-base">
                <BookOpenIcon className="size-4" />
                Suggested Learning Resources
              </CardTitle>
              <CardDescription>Roadmaps, study notes, and placement guides.</CardDescription>
            </div>
            <Button variant="ghost" size="xs" render={<Link href="/resources" />} nativeButton={false}>
              View All
            </Button>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {topResources.length === 0 ? (
              <p className="text-sm text-muted-foreground">No resources shared yet.</p>
            ) : (
              topResources.map(({ item: res, reasons }) => (
                <Link
                  key={res.id}
                  href={`/resources/${res.id}`}
                  className="flex flex-col gap-1.5 rounded-lg border p-3 transition-colors hover:bg-muted/40"
                >
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="outline">{res.resource_type.replace(/_/g, " ")}</Badge>
                    <span className="text-xs text-muted-foreground">
                      {res.bookmarks_count} bookmarks
                    </span>
                  </div>
                  <p className="text-sm font-medium">{res.title}</p>
                  {reasons[0] && (
                    <span className="text-xs text-muted-foreground">{reasons[0].label}</span>
                  )}
                </Link>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
      <DashboardContent />
    </Suspense>
  )
}
