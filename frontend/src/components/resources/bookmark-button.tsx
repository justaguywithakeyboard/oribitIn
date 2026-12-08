"use client"

import * as React from "react"
import { BookmarkIcon } from "lucide-react"
import { toast } from "sonner"

import { toggleResourceBookmarkAction } from "@/actions/resources"
import { Button } from "@/components/ui/button"

export function BookmarkButton({
  resourceId,
  initialCount,
  initialBookmarked,
}: {
  resourceId: string
  initialCount: number
  initialBookmarked: boolean
}) {
  const [bookmarked, setBookmarked] = React.useState(initialBookmarked)
  const [count, setCount] = React.useState(initialCount)
  const [pending, setPending] = React.useState(false)

  async function handleToggle() {
    if (pending) return
    const prev = bookmarked
    const prevCount = count
    setBookmarked(!prev)
    setCount(prev ? Math.max(0, prevCount - 1) : prevCount + 1)

    setPending(true)
    const res = await toggleResourceBookmarkAction(resourceId)
    setPending(false)
    if (res.error) {
      setBookmarked(prev)
      setCount(prevCount)
      toast.error(res.error)
    }
  }

  return (
    <Button
      type="button"
      size="xs"
      variant={bookmarked ? "default" : "outline"}
      onClick={handleToggle}
      disabled={pending}
    >
      <BookmarkIcon data-icon="inline-start" />
      {bookmarked ? "Saved" : "Bookmark"} ({count})
    </Button>
  )
}
