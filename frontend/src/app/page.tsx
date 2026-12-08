import Link from "next/link"
import {
  ArrowRightIcon,
  BookOpenIcon,
  CompassIcon,
  GraduationCapIcon,
  MessageSquareIcon,
  MessagesSquareIcon,
  ShieldCheckIcon,
  SparklesIcon,
  UsersIcon,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { COLLEGE_NAME, COLLEGE_SHORT } from "@/lib/constants/pesce"

const highlights = [
  {
    title: "Dual-Role Mentorship",
    description:
      "Every student can both guide others in areas they know and request mentorship in skills they want to learn—across any year or branch.",
    icon: GraduationCapIcon,
  },
  {
    title: "TeamUp — Find Your Squad",
    description:
      "Form hackathon, competitive programming, hardware, software, study, and open-source teams—or post a Looking for Teammates listing.",
    icon: UsersIcon,
  },
  {
    title: "Explainable Matching",
    description:
      "Deterministic, rule-based recommendations show clear reasons like shared skills, missing team roles, and common interests—zero black-box scores.",
    icon: SparklesIcon,
  },
  {
    title: "Community Q&A",
    description:
      "Ask questions on academics, placements, internships, and coding—with optional anonymous posting for sensitive questions.",
    icon: MessagesSquareIcon,
  },
  {
    title: "Learning Resources",
    description:
      "Browse and contribute PESCE study notes, roadmaps, placement experiences, and project ideas—and bookmark your favorites.",
    icon: BookOpenIcon,
  },
  {
    title: "Real-Time Chat & Safety",
    description:
      "Seamless 1:1 DMs, team project discussions, live notifications, profile visibility controls, user blocking, and moderation.",
    icon: MessageSquareIcon,
  },
]

export default function LandingPage() {
  return (
    <div className="flex min-h-svh flex-col bg-background">
      <header className="sticky top-0 z-30 border-b bg-background/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 md:px-6">
          <Link href="/" className="flex items-center gap-2.5 font-semibold tracking-tight">
            <span className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <CompassIcon className="size-5" />
            </span>
            <span className="text-lg">Orbitin</span>
          </Link>

          <div className="flex items-center gap-2">
            <Badge variant="secondary" className="hidden sm:inline-flex">
              {COLLEGE_SHORT}
            </Badge>
            <Button variant="ghost" size="sm" render={<Link href="/login" />} nativeButton={false}>
              Sign In
            </Button>
            <Button size="sm" render={<Link href="/signup" />} nativeButton={false}>
              Join Orbitin
              <ArrowRightIcon data-icon="inline-end" />
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <section className="mx-auto flex max-w-6xl flex-col items-center gap-6 px-4 py-16 text-center md:px-6 md:py-24">
          <Badge variant="outline">Built for {COLLEGE_NAME}</Badge>

          <h1 className="max-w-3xl text-4xl font-bold tracking-tight sm:text-5xl md:text-6xl">
            Connect. Collaborate. Grow across PESCE Mandya.
          </h1>

          <p className="max-w-2xl text-base text-muted-foreground sm:text-lg">
            Find senior and peer mentors, build hackathon &amp; competitive programming teams,
            exchange placement insights, and learn together on one unified campus network.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <Button size="lg" render={<Link href="/signup" />} nativeButton={false}>
              Get Started Free
              <ArrowRightIcon data-icon="inline-end" />
            </Button>
            <Button size="lg" variant="outline" render={<Link href="/login" />} nativeButton={false}>
              Sign In with Google, GitHub, or Email
            </Button>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-4 pt-2 text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <ShieldCheckIcon className="size-4 text-primary" />
              Self-declared affiliation (no college email required)
            </span>
            <Separator orientation="vertical" className="hidden h-4 sm:block" />
            <span>Cross-department &amp; cross-year collaboration</span>
            <Separator orientation="vertical" className="hidden h-4 sm:block" />
            <span>100% rule-based transparent matching</span>
          </div>
        </section>

        <section className="border-t bg-muted/30 py-16">
          <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 md:px-6">
            <div className="flex flex-col gap-2 text-center">
              <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
                One cohesive student ecosystem
              </h2>
              <p className="text-sm text-muted-foreground sm:text-base">
                Every workflow connects back to student profiles, shared skills, and real collaboration.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {highlights.map((item) => {
                const Icon = item.icon
                return (
                  <Card key={item.title}>
                    <CardHeader>
                      <div className="mb-1 flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                        <Icon className="size-5" />
                      </div>
                      <CardTitle className="text-base">{item.title}</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <CardDescription>{item.description}</CardDescription>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t py-6">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 text-xs text-muted-foreground sm:flex-row md:px-6">
          <span>Orbitin — Connect. Collaborate. Grow.</span>
          <span>{COLLEGE_NAME}</span>
        </div>
      </footer>
    </div>
  )
}
