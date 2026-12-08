"use client"

import * as React from "react"
import { ArrowBigUpIcon } from "lucide-react"
import { toast } from "sonner"

import { toggleVoteAction } from "@/actions/community"
import { Button } from "@/components/ui/button"

export function VoteButton({
  targetType,
  targetId,
  postId,
  initialCount,
  initialHasUpvoted,
}: {
  targetType: "post" | "comment"
  targetId: string
  postId: string
  initialCount: number
  initialHasUpvoted: boolean
}) {
  const [hasUpvoted, setHasUpvoted] = React.useState(initialHasUpvoted)
  const [count, setCount] = React.useState(initialCount)
  const [pending, setPending] = React.useState(false)

  async function handleToggle() {
    if (pending) return
    const prevUpvoted = hasUpvoted
    const prevCount = count
    setHasUpvoted(!prevUpvoted)
    setCount(prevUpvoted ? Math.max(0, prevCount - 1) : prevCount + 1)

    setPending(true)
    const res = await toggleVoteAction(targetType, targetId, postId)
    setPending(false)
    if (res.error) {
      setHasUpvoted(prevUpvoted)
      setCount(prevCount)
      toast.error(res.error)
    }
  }

  return (
    <Button
      type="button"
      size="xs"
      variant={hasUpvoted ? "default" : "outline"}
      onClick={handleToggle}
      disabled={pending}
    >
      <ArrowBigUpIcon data-icon="inline-start" />
      {count}
    </Button>
  )
}
