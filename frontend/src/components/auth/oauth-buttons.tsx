"use client"

import * as React from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { createClient } from "@/lib/supabase/client"

export function OAuthButtons({ nextPath = "/dashboard" }: { nextPath?: string }) {
  const [loadingProvider, setLoadingProvider] = React.useState<"google" | "github" | null>(null)

  async function handleOAuth(provider: "google" | "github") {
    try {
      setLoadingProvider(provider)
      const supabase = createClient()
      const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath)}`
      const { error } = await supabase.auth.signInWithOAuth({
        provider,
        options: { redirectTo },
      })
      if (error) {
        toast.error(error.message)
        setLoadingProvider(null)
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not start OAuth sign-in.")
      setLoadingProvider(null)
    }
  }

  return (
    <div className="grid grid-cols-2 gap-3">
      <Button
        type="button"
        variant="outline"
        disabled={loadingProvider !== null}
        onClick={() => handleOAuth("google")}
      >
        {loadingProvider === "google" ? (
          <Spinner data-icon="inline-start" />
        ) : (
          <svg aria-hidden="true" viewBox="0 0 24 24" data-icon="inline-start">
            <path
              fill="currentColor"
              d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27c3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10c5.35 0 9.25-3.67 9.25-9.09c0-1.15-.15-1.81-.15-1.81"
            />
          </svg>
        )}
        Google
      </Button>
      <Button
        type="button"
        variant="outline"
        disabled={loadingProvider !== null}
        onClick={() => handleOAuth("github")}
      >
        {loadingProvider === "github" ? (
          <Spinner data-icon="inline-start" />
        ) : (
          <svg aria-hidden="true" viewBox="0 0 24 24" data-icon="inline-start">
            <path
              fill="currentColor"
              d="M12 .5A12 12 0 0 0 8.21 23.9c.6.11.82-.26.82-.58v-2.03c-3.34.73-4.04-1.61-4.04-1.61c-.55-1.39-1.34-1.76-1.34-1.76c-1.09-.75.08-.73.08-.73c1.2.09 1.84 1.24 1.84 1.24c1.07 1.83 2.81 1.3 3.5 1c.11-.78.42-1.3.76-1.6c-2.66-.3-5.47-1.33-5.47-5.93c0-1.31.47-2.38 1.24-3.22c-.12-.3-.54-1.52.12-3.18c0 0 1-.32 3.3 1.23a11.5 11.5 0 0 1 6 0c2.28-1.55 3.29-1.23 3.29-1.23c.66 1.66.24 2.88.12 3.18c.77.84 1.24 1.91 1.24 3.22c0 4.61-2.81 5.63-5.48 5.92c.43.37.81 1.1.81 2.22v3.29c0 .32.22.69.83.57A12 12 0 0 0 12 .5"
            />
          </svg>
        )}
        GitHub
      </Button>
    </div>
  )
}
