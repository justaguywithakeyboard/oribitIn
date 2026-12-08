import { Suspense } from "react"
import type { Metadata } from "next"

import { AuthForm } from "@/components/auth/auth-form"
import { Skeleton } from "@/components/ui/skeleton"

export const metadata: Metadata = {
  title: "Sign In",
}

async function LoginContent({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>
}) {
  const params = await searchParams
  const nextPath = params.next && params.next.startsWith("/") ? params.next : "/dashboard"
  return <AuthForm mode="login" nextPath={nextPath} />
}

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>
}) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
      <LoginContent searchParams={searchParams} />
    </Suspense>
  )
}
