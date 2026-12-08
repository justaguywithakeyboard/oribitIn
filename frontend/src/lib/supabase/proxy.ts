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

const ONBOARDED_COOKIE = "orbitin_onboarded"

function redirectWithCookies(url: URL, sourceResponse: NextResponse) {
  const redirectResponse = NextResponse.redirect(url)
  sourceResponse.cookies.getAll().forEach((cookie) => {
    redirectResponse.cookies.set(cookie.name, cookie.value, cookie)
  })
  return redirectResponse
}

export async function updateSession(request: NextRequest) {
  const pathname = request.nextUrl.pathname
  const isHomePage = pathname === "/"
  const isAuthPage = AUTH_ROUTES.some((route) => pathname.startsWith(route))
  const isProtected = PROTECTED_PREFIXES.some((prefix) => pathname.startsWith(prefix))

  // Skip auth/DB overhead on Next.js RSC prefetches for protected routes; Server Components still enforce auth.
  const isPrefetch =
    request.headers.get("next-router-prefetch") === "1" ||
    request.headers.get("purpose") === "prefetch"
  if (isPrefetch && isProtected) {
    return NextResponse.next({ request })
  }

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

  // Verify JWT locally via JWKS (and refresh expired tokens if needed) without a network roundtrip on every navigation
  const { data: claimsData } = await supabase.auth.getClaims()
  const userId = claimsData?.claims?.sub

  if (!userId) {
    if (request.cookies.has(ONBOARDED_COOKIE)) {
      supabaseResponse.cookies.delete(ONBOARDED_COOKIE)
    }

    if (isProtected) {
      const loginUrl = request.nextUrl.clone()
      loginUrl.pathname = "/login"
      loginUrl.searchParams.set("next", pathname)
      return redirectWithCookies(loginUrl, supabaseResponse)
    }

    return supabaseResponse
  }

  if (isHomePage || isAuthPage || isProtected) {
    const hasOnboardedCookie = request.cookies.get(ONBOARDED_COOKIE)?.value === userId

    if (hasOnboardedCookie && (isHomePage || isAuthPage)) {
      const dashboardUrl = request.nextUrl.clone()
      dashboardUrl.pathname = "/dashboard"
      return redirectWithCookies(dashboardUrl, supabaseResponse)
    }

    const needsRoleCheck = pathname.startsWith("/moderation")
    const needsProfileLookup =
      !hasOnboardedCookie || needsRoleCheck || pathname.startsWith("/onboarding")

    if (needsProfileLookup) {
      const { data: profile } = await supabase
        .from("profiles")
        .select("onboarding_completed, role")
        .eq("id", userId)
        .maybeSingle()

      const onboarded = profile?.onboarding_completed ?? false

      if (onboarded) {
        supabaseResponse.cookies.set(ONBOARDED_COOKIE, userId, {
          httpOnly: true,
          sameSite: "lax",
          path: "/",
          maxAge: 60 * 60 * 24 * 7,
        })
      } else if (request.cookies.has(ONBOARDED_COOKIE)) {
        supabaseResponse.cookies.delete(ONBOARDED_COOKIE)
      }

      if (!onboarded && !pathname.startsWith("/onboarding")) {
        const onboardingUrl = request.nextUrl.clone()
        onboardingUrl.pathname = "/onboarding"
        return redirectWithCookies(onboardingUrl, supabaseResponse)
      }

      if (onboarded && (pathname.startsWith("/onboarding") || isAuthPage || isHomePage)) {
        const dashboardUrl = request.nextUrl.clone()
        dashboardUrl.pathname = "/dashboard"
        return redirectWithCookies(dashboardUrl, supabaseResponse)
      }

      if (
        needsRoleCheck &&
        profile?.role !== "moderator" &&
        profile?.role !== "admin"
      ) {
        const dashboardUrl = request.nextUrl.clone()
        dashboardUrl.pathname = "/dashboard"
        return redirectWithCookies(dashboardUrl, supabaseResponse)
      }
    }
  }

  return supabaseResponse
}
