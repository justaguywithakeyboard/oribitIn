import { Suspense } from "react"
import type { Metadata } from "next"
import Link from "next/link"
import { ArrowLeftIcon } from "lucide-react"

import { CreateTeamForm } from "@/components/teamup/create-team-form"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { requireAuthenticatedProfile } from "@/lib/auth/session"
import { getSkillsCatalog } from "@/lib/data/catalogs"

export const metadata: Metadata = {
  title: "Create Team",
}

async function NewTeamContent() {
  const [, skillsCatalog] = await Promise.all([
    requireAuthenticatedProfile(),
    getSkillsCatalog(),
  ])

  return (
    <div className="flex flex-col gap-4">
      <div>
        <Button variant="ghost" size="sm" render={<Link href="/teamup" />} nativeButton={false}>
          <ArrowLeftIcon data-icon="inline-start" />
          Back to TeamUp
        </Button>
      </div>
      <CreateTeamForm skills={skillsCatalog} />
    </div>
  )
}

export default function NewTeamPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
      <NewTeamContent />
    </Suspense>
  )
}
