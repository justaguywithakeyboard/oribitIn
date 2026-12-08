"use client"

import * as React from "react"
import Link from "next/link"
import { AlertTriangleIcon, RotateCcwIcon } from "lucide-react"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"

export default function AppErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-4 py-12">
      <Alert variant="destructive">
        <AlertTriangleIcon />
        <AlertTitle>Something went wrong</AlertTitle>
        <AlertDescription>
          {error.message || "An unexpected error occurred while loading this page."}
        </AlertDescription>
      </Alert>

      <div className="flex flex-wrap gap-2">
        <Button type="button" onClick={reset}>
          <RotateCcwIcon data-icon="inline-start" />
          Try Again
        </Button>
        <Button variant="outline" render={<Link href="/dashboard" />} nativeButton={false}>
          Return to Dashboard
        </Button>
      </div>
    </div>
  )
}
