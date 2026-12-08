import Link from "next/link"
import { CompassIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"

export default function NotFound() {
  return (
    <div className="flex min-h-svh items-center justify-center p-6">
      <Empty className="max-w-md border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <CompassIcon />
          </EmptyMedia>
          <EmptyTitle>Page not found</EmptyTitle>
          <EmptyDescription>
            The page, student profile, or thread you&apos;re looking for doesn&apos;t exist or
            isn&apos;t accessible.
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent className="flex flex-row justify-center gap-2">
          <Button render={<Link href="/dashboard" />} nativeButton={false}>
            Go to Dashboard
          </Button>
          <Button variant="outline" render={<Link href="/" />} nativeButton={false}>
            Home
          </Button>
        </EmptyContent>
      </Empty>
    </div>
  )
}
