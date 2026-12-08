import { Suspense } from "react"
import Link from "next/link"
import {
  ArrowRightIcon,
  BookOpenIcon,
  CompassIcon,
  GraduationCapIcon,
  MessageSquareIcon,
  MessagesSquareIcon,
  UsersIcon,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { requireAuthenticatedProfile } from "@/lib/auth/session"
import { formatYearLabel } from "@/lib/utils"

async function DashboardContent() {
  const { profile } = await requireAuthenticatedProfile()

  const quickSections = [
    {
      title: "Discover Peers",
      description: "Find PESCE students by skills, interests, department, and year.",
      href: "/discover",
      icon: CompassIcon,
    },
    {
      title: "Mentorship",
      description: "Connect with seniors or peer mentors, and manage active guidance.",
      href: "/mentorship",
      icon: GraduationCapIcon,
    },
    {
      title: "TeamUp",
      description: "Join hackathon, CP, project, or open-source squads—or list yourself.",
      href: "/teamup",
      icon: UsersIcon,
    },
    {
      title: "Community Q&A",
      description: "Ask technical, placement, or academic questions openly or anonymously.",
      href: "/community",
      icon: MessagesSquareIcon,
    },
    {
      title: "Learning Resources",
      description: "Roadmaps, study notes, placement experiences, and project ideas.",
      href: "/resources",
      icon: BookOpenIcon,
    },
    {
      title: "Messages",
      description: "Real-time 1:1 DMs and team project discussions.",
      href: "/messages",
      icon: MessageSquareIcon,
    },
  ]

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Badge variant="secondary">
              {profile.degree_program} · {profile.department} · {formatYearLabel(profile.academic_year)} (Sem{" "}
              {profile.semester})
            </Badge>
            {profile.is_mentor && <Badge>Available as Mentor</Badge>}
          </div>
          <CardTitle className="text-2xl">Welcome back, {profile.full_name}</CardTitle>
          <CardDescription>
            {profile.headline || "Connect. Collaborate. Grow across PES College of Engineering, Mandya."}
          </CardDescription>
        </CardHeader>
        <CardFooter className="flex flex-wrap gap-2">
          <Button render={<Link href="/mentorship" />} nativeButton={false}>
            Find a Mentor
            <ArrowRightIcon data-icon="inline-end" />
          </Button>
          <Button variant="outline" render={<Link href="/teamup" />} nativeButton={false}>
            Explore TeamUp
          </Button>
          <Button variant="ghost" render={<Link href="/profile" />} nativeButton={false}>
            Edit Profile
          </Button>
        </CardFooter>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {quickSections.map((sec) => {
          const Icon = sec.icon
          return (
            <Card key={sec.href}>
              <CardHeader>
                <div className="flex items-center gap-2 text-primary">
                  <Icon className="size-5" />
                  <CardTitle className="text-base">{sec.title}</CardTitle>
                </div>
                <CardDescription>{sec.description}</CardDescription>
              </CardHeader>
              <CardFooter>
                <Button variant="outline" size="sm" render={<Link href={sec.href} />} nativeButton={false}>
                  Open {sec.title}
                  <ArrowRightIcon data-icon="inline-end" />
                </Button>
              </CardFooter>
            </Card>
          )
        })}
      </div>
    </div>
  )
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<Skeleton className="h-72 w-full rounded-xl" />}>
      <DashboardContent />
    </Suspense>
  )
}
