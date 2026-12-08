import Link from "next/link"
import { ArrowRightIcon, GraduationCapIcon } from "lucide-react"

import { MatchReasons } from "@/components/profiles/match-reasons"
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
import type { MatchProfile, MatchReason } from "@/lib/matching/types"
import { formatYearLabel, getInitials } from "@/lib/utils"

type ProfileCardProps = {
  profile: MatchProfile
  reasons?: MatchReason[]
  actionSlot?: React.ReactNode
}

export function ProfileCard({ profile, reasons, actionSlot }: ProfileCardProps) {
  const teachSkills = profile.skills.filter((s) => s.intent === "teach")
  const hasSkills = profile.skills.filter((s) => s.intent === "has")
  const displaySkills = [...teachSkills, ...hasSkills].slice(0, 4)

  return (
    <Card className="flex h-full flex-col">
      <CardHeader className="flex flex-row items-start gap-3">
        <Avatar className="size-11 shrink-0">
          <AvatarImage src={profile.avatar_url ?? undefined} alt={profile.full_name} />
          <AvatarFallback>{getInitials(profile.full_name)}</AvatarFallback>
        </Avatar>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex min-w-0 flex-wrap items-center gap-1.5">
            <CardTitle className="max-w-full truncate text-base">
              <Link href={`/u/${profile.username}`} className="hover:underline">
                {profile.full_name}
              </Link>
            </CardTitle>
            {profile.is_mentor && (
              <Badge variant="default" className="shrink-0 gap-1 whitespace-nowrap">
                <GraduationCapIcon className="size-3" />
                Mentor
              </Badge>
            )}
          </div>
          <CardDescription className="truncate">
            {profile.degree_program} · {profile.department} · {formatYearLabel(profile.academic_year)}
          </CardDescription>
        </div>
      </CardHeader>

      <CardContent className="flex flex-1 flex-col gap-3">
        {profile.headline && (
          <p className="line-clamp-2 text-sm text-muted-foreground">{profile.headline}</p>
        )}

        {displaySkills.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {displaySkills.map((skill) => (
              <Badge key={`${skill.id}-${skill.intent}`} variant="outline">
                {skill.name}
              </Badge>
            ))}
          </div>
        )}

        {reasons && reasons.length > 0 && <MatchReasons reasons={reasons} max={2} />}
      </CardContent>

      <CardFooter className="flex flex-wrap items-center justify-between gap-2">
        <Button
          variant="outline"
          size="sm"
          render={<Link href={`/u/${profile.username}`} />}
          nativeButton={false}
        >
          View Profile
          <ArrowRightIcon data-icon="inline-end" />
        </Button>
        {actionSlot}
      </CardFooter>
    </Card>
  )
}
