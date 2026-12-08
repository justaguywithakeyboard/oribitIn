import { Suspense } from "react"
import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { CompassIcon } from "lucide-react"

import { OnboardingWizard } from "@/components/auth/onboarding-wizard"
import { Skeleton } from "@/components/ui/skeleton"
import { createClient } from "@/lib/supabase/server"

export const metadata: Metadata = {
  title: "Complete Your PESCE Profile",
}

async function OnboardingContent() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect("/login")
  }

  const [{ data: profile }, { data: skills }, { data: interests }] = await Promise.all([
    supabase
      .from("profiles")
      .select("full_name, username, github_url, onboarding_completed")
      .eq("id", user.id)
      .maybeSingle(),
    supabase.from("skills_catalog").select("id, slug, name, category").order("name"),
    supabase.from("interests_catalog").select("id, slug, name").order("name"),
  ])

  if (profile?.onboarding_completed) {
    redirect("/dashboard")
  }

  return (
    <OnboardingWizard
      initialProfile={{
        full_name: profile?.full_name ?? "PESCE Student",
        username: profile?.username ?? `student-${user.id.slice(0, 6)}`,
        github_url: profile?.github_url ?? null,
      }}
      skills={skills ?? []}
      interests={interests ?? []}
    />
  )
}

export default function OnboardingPage() {
  return (
    <div className="flex min-h-svh flex-col items-center justify-center bg-muted/40 p-4 md:p-8">
      <div className="mb-6 flex items-center gap-2.5 font-semibold tracking-tight">
        <span className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
          <CompassIcon className="size-5" />
        </span>
        <span className="text-lg">Orbitin Onboarding</span>
      </div>
      <Suspense fallback={<Skeleton className="h-[32rem] w-full max-w-2xl rounded-xl" />}>
        <OnboardingContent />
      </Suspense>
    </div>
  )
}
