import { NextResponse, type NextRequest } from "next/server"
import { createServerClient } from "@supabase/ssr"

import type { Database } from "@/types/database"

const AUTH_ROUTES = ["/login", "/signup"]
const PROTECTED_PREFIXES = [
  "/dashboard",
  "/discover",
  "/mentorship",
  "/teamup",
  "/community",
  "/resources",
  "/messages",
  "/notifications",
  "/profile",
  "/u",
  "/moderation",
  "/onboarding",
]

function redirectWithCookies(url: URL, sourceResponse: NextResponse) {
  const redirectResponse = NextResponse.redirect(url)
  sourceResponse.cookies.getAll().forEach((cookie) => {
    redirectResponse.cookies.set(cookie.name, cookie.value, cookie)
  })
  return redirectResponse
}

export async function updateSession(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  if (!url || !anonKey) {
    return NextResponse.next({ request })
  }

  let supabaseResponse = NextResponse.next({ request })

  const supabase = createServerClient<Database>(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll()
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
        supabaseResponse = NextResponse.next({ request })
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options)
        )
      },
    },
  })

  // Validate session with Supabase Auth server before routing decisions
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const pathname = request.nextUrl.pathname
  const isAuthPage = AUTH_ROUTES.some((route) => pathname.startsWith(route))
  const isProtected = PROTECTED_PREFIXES.some((prefix) => pathname.startsWith(prefix))

  if (!user && isProtected) {
    const loginUrl = request.nextUrl.clone()
    loginUrl.pathname = "/login"
    loginUrl.searchParams.set("next", pathname)
    return redirectWithCookies(loginUrl, supabaseResponse)
  }

  if (user && (isAuthPage || isProtected)) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("onboarding_completed, role")
      .eq("id", user.id)
      .maybeSingle()

    const onboarded = profile?.onboarding_completed ?? false

    if (!onboarded && !pathname.startsWith("/onboarding")) {
      const onboardingUrl = request.nextUrl.clone()
      onboardingUrl.pathname = "/onboarding"
      return redirectWithCookies(onboardingUrl, supabaseResponse)
    }

    if (onboarded && (pathname.startsWith("/onboarding") || isAuthPage)) {
      const dashboardUrl = request.nextUrl.clone()
      dashboardUrl.pathname = "/dashboard"
      return redirectWithCookies(dashboardUrl, supabaseResponse)
    }

    if (
      pathname.startsWith("/moderation") &&
      profile?.role !== "moderator" &&
      profile?.role !== "admin"
    ) {
      const dashboardUrl = request.nextUrl.clone()
      dashboardUrl.pathname = "/dashboard"
      return redirectWithCookies(dashboardUrl, supabaseResponse)
    }
  }

  return supabaseResponse
}
