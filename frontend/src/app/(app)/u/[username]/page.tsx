import { Suspense } from "react"
import Link from "next/link"
import { notFound } from "next/navigation"
import {
  AwardIcon,
  BriefcaseIcon,
  ExternalLinkIcon,
  FolderGit2Icon,
  GraduationCapIcon,
  PencilIcon,
} from "lucide-react"

import { MatchReasons } from "@/components/profiles/match-reasons"
import { MessageUserButton } from "@/components/profiles/message-user-button"
import { ReportBlockMenu } from "@/components/safety/report-block-menu"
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
import { enrichProfiles, getProfileByUsername } from "@/lib/data/profiles"
import { scorePeerMatch } from "@/lib/matching/peer-matcher"
import { formatYearLabel, getInitials } from "@/lib/utils"

type AchievementEntry = { id?: string; title: string; subtitle?: string; year?: string }

async function PublicProfileContent({ params }: { params: Promise<{ username: string }> }) {
  const { username } = await params
  const [{ userId, profile: viewerRaw }, target] = await Promise.all([
    requireAuthenticatedProfile(),
    getProfileByUsername(username),
  ])

  if (!target) {
    notFound()
  }

  const isOwn = target.raw.id === userId
  const [viewerEnriched] = await enrichProfiles([viewerRaw])
  const peerMatch = !isOwn && viewerEnriched ? scorePeerMatch(viewerEnriched, target.enriched) : null

  const teachSkills = target.enriched.skills.filter((s) => s.intent === "teach")
  const hasSkills = target.enriched.skills.filter((s) => s.intent === "has")
  const learnSkills = target.enriched.skills.filter((s) => s.intent === "learn")
  const achievements = Array.isArray(target.raw.achievements)
    ? (target.raw.achievements as AchievementEntry[])
    : []
  const experiences = Array.isArray(target.raw.experience)
    ? (target.raw.experience as AchievementEntry[])
    : []

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-4">
            <Avatar className="size-16 shrink-0">
              <AvatarImage src={target.raw.avatar_url ?? undefined} alt={target.raw.full_name} />
              <AvatarFallback>{getInitials(target.raw.full_name)}</AvatarFallback>
            </Avatar>
            <div className="flex flex-col gap-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <CardTitle className="text-2xl">{target.raw.full_name}</CardTitle>
                {target.raw.is_mentor && (
                  <Badge>
                    <GraduationCapIcon data-icon="inline-start" />
                    Mentor
                  </Badge>
                )}
              </div>
              <CardDescription>
                @{target.raw.username} · {target.raw.degree_program} {target.raw.department} ·{" "}
                {formatYearLabel(target.raw.academic_year)} (Sem {target.raw.semester}) ·{" "}
                {target.raw.college_affiliation}
              </CardDescription>
              {target.raw.headline && <p className="text-sm font-medium">{target.raw.headline}</p>}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isOwn ? (
              <Button variant="outline" size="sm" render={<Link href="/profile" />} nativeButton={false}>
                <PencilIcon data-icon="inline-start" />
                Edit Profile
              </Button>
            ) : (
              <>
                <MessageUserButton targetUserId={target.raw.id} />
                {target.raw.is_mentor && (
                  <Button
                    variant="outline"
                    size="sm"
                    render={<Link href={`/mentorship?mentor=${target.raw.id}`} />}
                    nativeButton={false}
                  >
                    Request Mentorship
                  </Button>
                )}
                <ReportBlockMenu
                  targetType="profile"
                  targetId={target.raw.id}
                  targetUserId={target.raw.id}
                  targetLabel={target.raw.full_name}
                />
              </>
            )}
          </div>
        </CardHeader>

        <CardContent className="flex flex-col gap-4">
          {target.raw.bio && <p className="text-sm leading-relaxed text-muted-foreground">{target.raw.bio}</p>}

          <div className="flex flex-wrap gap-2">
            {target.raw.github_url && (
              <Button
                variant="outline"
                size="xs"
                render={<a href={target.raw.github_url} target="_blank" rel="noreferrer" />}
                nativeButton={false}
              >
                GitHub
                <ExternalLinkIcon data-icon="inline-end" />
              </Button>
            )}
            {target.raw.linkedin_url && (
              <Button
                variant="outline"
                size="xs"
                render={<a href={target.raw.linkedin_url} target="_blank" rel="noreferrer" />}
                nativeButton={false}
              >
                LinkedIn
                <ExternalLinkIcon data-icon="inline-end" />
              </Button>
            )}
            {target.raw.portfolio_url && (
              <Button
                variant="outline"
                size="xs"
                render={<a href={target.raw.portfolio_url} target="_blank" rel="noreferrer" />}
                nativeButton={false}
              >
                Portfolio
                <ExternalLinkIcon data-icon="inline-end" />
              </Button>
            )}
          </div>

          {peerMatch && peerMatch.reasons.length > 0 && (
            <MatchReasons reasons={peerMatch.reasons} max={4} />
          )}
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Skills &amp; Learning Goals</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-5">
            {teachSkills.length > 0 && (
              <div className="flex flex-col gap-2">
                <span className="text-xs font-medium text-muted-foreground">CAN HELP OTHERS WITH</span>
                <div className="flex flex-wrap gap-1.5">
                  {teachSkills.map((s) => (
                    <Badge key={s.id} variant="default">
                      {s.name}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {hasSkills.length > 0 && (
              <div className="flex flex-col gap-2">
                <span className="text-xs font-medium text-muted-foreground">SKILLS &amp; EXPERTISE</span>
                <div className="flex flex-wrap gap-1.5">
                  {hasSkills.map((s) => (
                    <Badge key={s.id} variant="secondary">
                      {s.name}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {learnSkills.length > 0 && (
              <div className="flex flex-col gap-2">
                <span className="text-xs font-medium text-muted-foreground">WANTS TO LEARN</span>
                <div className="flex flex-wrap gap-1.5">
                  {learnSkills.map((s) => (
                    <Badge key={s.id} variant="outline">
                      {s.name}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {target.enriched.interests.length > 0 && (
              <div className="flex flex-col gap-2">
                <span className="text-xs font-medium text-muted-foreground">INTERESTS</span>
                <div className="flex flex-wrap gap-1.5">
                  {target.enriched.interests.map((i) => (
                    <Badge key={i.id} variant="outline">
                      {i.name}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Mentorship Availability</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3 text-sm">
            {target.raw.is_mentor ? (
              <>
                <p className="font-medium">
                  {target.raw.mentor_headline || "Open to guiding fellow PESCE students."}
                </p>
                <p className="text-muted-foreground">
                  Open slots:{" "}
                  {Math.max(
                    0,
                    target.raw.mentor_capacity - (target.enriched.active_mentee_count ?? 0)
                  )}{" "}
                  of {target.raw.mentor_capacity}
                </p>
                {target.raw.availability_note && (
                  <p className="text-muted-foreground">Availability: {target.raw.availability_note}</p>
                )}
              </>
            ) : (
              <p className="text-muted-foreground">Currently focused on learning &amp; team projects.</p>
            )}
          </CardContent>
        </Card>
      </div>

      {target.projects.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FolderGit2Icon className="size-5" />
              Projects
            </CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            {target.projects.map((proj) => (
              <Card key={proj.id}>
                <CardHeader>
                  <CardTitle className="text-base">{proj.title}</CardTitle>
                  <CardDescription>{proj.description}</CardDescription>
                </CardHeader>
                <CardContent className="flex flex-wrap gap-1.5">
                  {proj.tech_stack.map((tech) => (
                    <Badge key={tech} variant="secondary">
                      {tech}
                    </Badge>
                  ))}
                </CardContent>
              </Card>
            ))}
          </CardContent>
        </Card>
      )}

      {(achievements.length > 0 || experiences.length > 0) && (
        <div className="grid gap-6 md:grid-cols-2">
          {achievements.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <AwardIcon className="size-4" />
                  Achievements
                </CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-2.5">
                {achievements.map((a, i) => (
                  <div key={a.id ?? i} className="rounded-lg border p-3">
                    <p className="text-sm font-medium">{a.title}</p>
                    {(a.subtitle || a.year) && (
                      <p className="text-xs text-muted-foreground">
                        {[a.subtitle, a.year].filter(Boolean).join(" · ")}
                      </p>
                    )}
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
          {experiences.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <BriefcaseIcon className="size-4" />
                  Experience
                </CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-2.5">
                {experiences.map((ex, i) => (
                  <div key={ex.id ?? i} className="rounded-lg border p-3">
                    <p className="text-sm font-medium">{ex.title}</p>
                    {(ex.subtitle || ex.year) && (
                      <p className="text-xs text-muted-foreground">
                        {[ex.subtitle, ex.year].filter(Boolean).join(" · ")}
                      </p>
                    )}
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  )
}

export default function PublicProfilePage({
  params,
}: {
  params: Promise<{ username: string }>
}) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
      <PublicProfileContent params={params} />
    </Suspense>
  )
}
