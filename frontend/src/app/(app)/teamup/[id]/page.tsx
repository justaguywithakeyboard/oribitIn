import { Suspense } from "react"
import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import {
  ArrowLeftIcon,
  CalendarIcon,
  ExternalLinkIcon,
  MessageSquareIcon,
  UsersIcon,
} from "lucide-react"

import { ReportBlockMenu } from "@/components/safety/report-block-menu"
import {
  ApplyToTeamDialog,
  TeamLeaderControls,
  type PendingJoinRequest,
} from "@/components/teamup/team-detail-panels"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { requireAuthenticatedProfile } from "@/lib/auth/session"
import { enrichProfiles } from "@/lib/data/profiles"
import { createClient } from "@/lib/supabase/server"
import { getInitials } from "@/lib/utils"
import type { Database } from "@/types/database"

export const metadata: Metadata = {
  title: "Team Details",
}

type ProfileRow = Database["public"]["Tables"]["profiles"]["Row"]
type OpenRole = { role: string; slots: number; filled: number; skills?: string[] }
type ProjectLink = { label: string; url: string }

async function TeamDetailContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const [{ userId }, supabase] = await Promise.all([
    requireAuthenticatedProfile(),
    createClient(),
  ])

  const { data: team } = await supabase.from("teams").select("*").eq("id", id).maybeSingle()
  if (!team) notFound()

  const isLeader = team.leader_id === userId

  const [
    { data: memberRows },
    { data: myRequest },
    { data: teamConversation },
    { data: pendingRequestRows },
  ] = await Promise.all([
    supabase.from("team_members").select("*").eq("team_id", team.id).order("is_leader", { ascending: false }),
    supabase
      .from("team_join_requests")
      .select("id, status")
      .eq("team_id", team.id)
      .eq("applicant_id", userId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase.from("conversations").select("id").eq("team_id", team.id).maybeSingle(),
    isLeader
      ? supabase
          .from("team_join_requests")
          .select("*")
          .eq("team_id", team.id)
          .eq("status", "pending")
          .order("created_at", { ascending: true })
      : Promise.resolve({ data: [] }),
  ])

  const profileIds = Array.from(
    new Set([
      ...(memberRows ?? []).map((m) => m.profile_id),
      ...(pendingRequestRows ?? []).map((r) => r.applicant_id),
    ])
  )

  const { data: profileRows } =
    profileIds.length > 0
      ? await supabase.from("profiles").select("*").in("id", profileIds)
      : { data: [] as ProfileRow[] }

  const enrichedMembers = await enrichProfiles(profileRows ?? [])
  const profileMap = new Map(enrichedMembers.map((p) => [p.id, p]))

  const isMember = (memberRows ?? []).some((m) => m.profile_id === userId)

  // Compute missing skills gap: required_skills not yet covered by current members' has/teach skills
  const coveredSkillNames = new Set<string>()
  for (const m of memberRows ?? []) {
    const mp = profileMap.get(m.profile_id)
    if (!mp) continue
    for (const s of mp.skills) {
      if (s.intent === "has" || s.intent === "teach") {
        coveredSkillNames.add(s.name.toLowerCase())
        coveredSkillNames.add(s.slug.toLowerCase())
      }
    }
  }
  const missingSkills = team.required_skills.filter(
    (req) => !coveredSkillNames.has(req.toLowerCase())
  )

  const openRoles = Array.isArray(team.open_roles) ? (team.open_roles as OpenRole[]) : []
  const projectLinks = Array.isArray(team.project_links)
    ? (team.project_links as ProjectLink[])
    : []

  const pendingRequests: PendingJoinRequest[] = (pendingRequestRows ?? []).map((r) => {
    const app = profileMap.get(r.applicant_id)
    return {
      id: r.id,
      desired_role: r.desired_role,
      message: r.message,
      relevant_links: r.relevant_links,
      applicant: {
        id: r.applicant_id,
        username: app?.username ?? "student",
        full_name: app?.full_name ?? "PESCE Student",
        avatar_url: app?.avatar_url ?? null,
        department: app?.department ?? "PESCE",
        academic_year: app?.academic_year ?? 1,
      },
    }
  })

  const memberControlsList = (memberRows ?? []).map((m) => {
    const mp = profileMap.get(m.profile_id)
    return {
      id: m.id,
      profile_id: m.profile_id,
      full_name: mp?.full_name ?? "PESCE Student",
      role_title: m.role_title,
      is_leader: m.is_leader,
    }
  })

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Button variant="ghost" size="sm" render={<Link href="/teamup" />} nativeButton={false}>
          <ArrowLeftIcon data-icon="inline-start" />
          Back to TeamUp
        </Button>
      </div>

      <Card>
        <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="secondary">{team.category.replace(/_/g, " ")}</Badge>
              <Badge variant={team.recruitment_status === "open" ? "default" : "outline"}>
                {team.recruitment_status}
              </Badge>
              <span className="flex items-center gap-1 text-xs text-muted-foreground">
                <UsersIcon className="size-3.5" />
                {memberRows?.length ?? 1}/{team.max_members} members
              </span>
              {team.event_deadline && (
                <span className="flex items-center gap-1 text-xs text-muted-foreground">
                  <CalendarIcon className="size-3.5" />
                  Deadline: {team.event_deadline}
                </span>
              )}
            </div>
            <CardTitle className="text-2xl">{team.title}</CardTitle>
            <CardDescription className="text-sm leading-relaxed">
              {team.description}
            </CardDescription>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isMember && teamConversation && (
              <Button
                variant="outline"
                size="sm"
                render={<Link href={`/messages/${teamConversation.id}`} />}
                nativeButton={false}
              >
                <MessageSquareIcon data-icon="inline-start" />
                Team Discussion
              </Button>
            )}

            {!isMember && (
              <ApplyToTeamDialog
                teamId={team.id}
                teamTitle={team.title}
                openRoles={openRoles.map((r) => r.role)}
                disabled={
                  team.recruitment_status !== "open" ||
                  (memberRows?.length ?? 0) >= team.max_members ||
                  myRequest?.status === "pending"
                }
                disabledLabel={
                  myRequest?.status === "pending"
                    ? "Request Pending"
                    : team.recruitment_status !== "open"
                      ? `Recruitment ${team.recruitment_status}`
                      : "Team Full"
                }
              />
            )}

            {!isLeader && (
              <ReportBlockMenu
                targetType="team"
                targetId={team.id}
                targetUserId={team.leader_id}
                targetLabel={team.title}
                allowBlock={false}
              />
            )}
          </div>
        </CardHeader>

        <CardContent className="flex flex-col gap-5">
          {team.preferred_experience && (
            <p className="text-sm text-muted-foreground">
              <strong>Preferred experience:</strong> {team.preferred_experience}
            </p>
          )}

          <div className="grid gap-4 md:grid-cols-2">
            <div className="flex flex-col gap-2">
              <span className="text-xs font-medium text-muted-foreground">REQUIRED SKILLS</span>
              <div className="flex flex-wrap gap-1.5">
                {team.required_skills.map((skill) => (
                  <Badge key={skill} variant="secondary">
                    {skill}
                  </Badge>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <span className="text-xs font-medium text-muted-foreground">
                STILL NEEDED (SKILLS GAP)
              </span>
              {missingSkills.length === 0 ? (
                <span className="text-xs text-muted-foreground">
                  Core required skills are currently covered by team members.
                </span>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {missingSkills.map((skill) => (
                    <Badge key={skill} variant="outline">
                      {skill}
                    </Badge>
                  ))}
                </div>
              )}
            </div>
          </div>

          {projectLinks.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {projectLinks.map((lnk, i) => (
                <Button
                  key={`${lnk.url}-${i}`}
                  variant="outline"
                  size="xs"
                  render={<a href={lnk.url} target="_blank" rel="noreferrer" />}
                  nativeButton={false}
                >
                  {lnk.label}
                  <ExternalLinkIcon data-icon="inline-end" />
                </Button>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Open Roles</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {openRoles.length === 0 ? (
              <p className="text-sm text-muted-foreground">General collaborators welcome.</p>
            ) : (
              openRoles.map((r, i) => (
                <div key={`${r.role}-${i}`} className="flex flex-col gap-1.5 rounded-lg border p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium">{r.role}</span>
                    <Badge variant="outline">{r.slots} slot{r.slots === 1 ? "" : "s"}</Badge>
                  </div>
                  {r.skills && r.skills.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {r.skills.map((s) => (
                        <Badge key={s} variant="secondary">
                          {s}
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Team Members ({memberRows?.length ?? 0})</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {(memberRows ?? []).map((m) => {
              const mp = profileMap.get(m.profile_id)
              return (
                <Link
                  key={m.id}
                  href={`/u/${mp?.username ?? ""}`}
                  className="flex items-center justify-between gap-3 rounded-lg border p-3 hover:bg-muted/40"
                >
                  <div className="flex items-center gap-3">
                    <Avatar className="size-9">
                      <AvatarImage src={mp?.avatar_url ?? undefined} alt={mp?.full_name ?? "Member"} />
                      <AvatarFallback>{getInitials(mp?.full_name)}</AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="text-sm font-medium">{mp?.full_name ?? "PESCE Student"}</p>
                      <p className="text-xs text-muted-foreground">
                        {mp?.department} · Year {mp?.academic_year}
                      </p>
                    </div>
                  </div>
                  <Badge variant={m.is_leader ? "default" : "secondary"}>
                    {m.is_leader ? "Team Lead" : m.role_title}
                  </Badge>
                </Link>
              )
            })}
          </CardContent>
        </Card>
      </div>

      {isLeader && (
        <TeamLeaderControls
          teamId={team.id}
          currentStatus={team.recruitment_status}
          pendingRequests={pendingRequests}
          projectLinks={projectLinks}
          members={memberControlsList}
        />
      )}
    </div>
  )
}

export default function TeamDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
      <TeamDetailContent params={params} />
    </Suspense>
  )
}
