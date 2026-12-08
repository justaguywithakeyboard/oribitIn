"use client"

import * as React from "react"
import Link from "next/link"
import { EyeOffIcon, ReplyIcon, SendIcon, Trash2Icon } from "lucide-react"
import { toast } from "sonner"

import { createCommentAction, deleteCommentAction } from "@/actions/community"
import { VoteButton } from "@/components/community/vote-button"
import { ReportBlockMenu } from "@/components/safety/report-block-menu"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Spinner } from "@/components/ui/spinner"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { getInitials } from "@/lib/utils"

export type PublicComment = {
  id: string
  post_id: string
  parent_comment_id: string | null
  body: string
  is_anonymous: boolean
  upvotes_count: number
  created_at: string
  author_id: string | null
  author_username: string | null
  author_full_name: string
  author_avatar_url: string | null
  author_department: string | null
  author_academic_year: number | null
  is_own_comment: boolean
  viewer_has_upvoted: boolean
}

function CommentForm({
  postId,
  parentCommentId = null,
  placeholder,
  onSuccess,
  onCancel,
}: {
  postId: string
  parentCommentId?: string | null
  placeholder?: string
  onSuccess?: () => void
  onCancel?: () => void
}) {
  const [body, setBody] = React.useState("")
  const [isAnonymous, setIsAnonymous] = React.useState(false)
  const [pending, setPending] = React.useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setPending(true)
    const res = await createCommentAction({
      post_id: postId,
      parent_comment_id: parentCommentId,
      body,
      is_anonymous: isAnonymous,
    })
    setPending(false)
    if (res.error) {
      toast.error(res.error)
      return
    }
    toast.success(isAnonymous ? "Anonymous answer posted!" : "Answer posted!")
    setBody("")
    setIsAnonymous(false)
    onSuccess?.()
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3 rounded-xl border bg-card p-4">
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor={`reply-${parentCommentId ?? "root"}`}>
            {parentCommentId ? "Write a reply" : "Share your answer"}
          </FieldLabel>
          <Textarea
            id={`reply-${parentCommentId ?? "root"}`}
            rows={parentCommentId ? 2 : 3}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder={placeholder ?? "Write a helpful answer, tip, or follow-up..."}
            required
          />
        </Field>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <Field orientation="horizontal" className="w-auto gap-2">
            <Switch
              id={`anon-reply-${parentCommentId ?? "root"}`}
              checked={isAnonymous}
              onCheckedChange={setIsAnonymous}
            />
            <FieldLabel
              htmlFor={`anon-reply-${parentCommentId ?? "root"}`}
              className="flex items-center gap-1.5 font-normal"
            >
              <EyeOffIcon className="size-3.5 text-muted-foreground" />
              Answer anonymously
            </FieldLabel>
          </Field>

          <div className="flex items-center gap-2">
            {onCancel && (
              <Button type="button" variant="ghost" size="sm" onClick={onCancel}>
                Cancel
              </Button>
            )}
            <Button type="submit" size="sm" disabled={pending}>
              {pending ? (
                <Spinner data-icon="inline-start" />
              ) : (
                <SendIcon data-icon="inline-start" />
              )}
              {isAnonymous ? "Post Anonymously" : "Post Answer"}
            </Button>
          </div>
        </div>
        {isAnonymous && (
          <FieldDescription>
            Your name will appear as &ldquo;Anonymous PESCE Student&rdquo; and reply notifications
            will not reveal your identity.
          </FieldDescription>
        )}
      </FieldGroup>
    </form>
  )
}

export function CommentThread({
  postId,
  comments,
}: {
  postId: string
  comments: PublicComment[]
}) {
  const [replyingToId, setReplyingToId] = React.useState<string | null>(null)

  const topLevel = comments.filter((c) => !c.parent_comment_id)
  const childrenByParent = new Map<string, PublicComment[]>()
  for (const c of comments) {
    if (!c.parent_comment_id) continue
    const list = childrenByParent.get(c.parent_comment_id) ?? []
    list.push(c)
    childrenByParent.set(c.parent_comment_id, list)
  }

  function renderComment(comment: PublicComment, depth = 0) {
    const replies = childrenByParent.get(comment.id) ?? []

    return (
      <div key={comment.id} className={depth > 0 ? "ml-6 border-l pl-4" : ""}>
        <Card>
          <CardHeader className="flex flex-row items-start justify-between gap-3 pb-2">
            <div className="flex items-center gap-2.5">
              <Avatar className="size-8">
                <AvatarImage
                  src={comment.author_avatar_url ?? undefined}
                  alt={comment.author_full_name}
                />
                <AvatarFallback>
                  {comment.is_anonymous ? "?" : getInitials(comment.author_full_name)}
                </AvatarFallback>
              </Avatar>
              <div className="flex flex-wrap items-center gap-2">
                {comment.is_anonymous || !comment.author_username ? (
                  <span className="text-sm font-medium">{comment.author_full_name}</span>
                ) : (
                  <Link
                    href={`/u/${comment.author_username}`}
                    className="text-sm font-medium hover:underline"
                  >
                    {comment.author_full_name}
                  </Link>
                )}

                {comment.is_anonymous && (
                  <Badge variant="outline" className="gap-1">
                    <EyeOffIcon className="size-3" />
                    Anonymous
                  </Badge>
                )}

                {!comment.is_anonymous && comment.author_department && (
                  <span className="text-xs text-muted-foreground">
                    {comment.author_department} · Yr {comment.author_academic_year}
                  </span>
                )}

                {comment.is_own_comment && <Badge variant="secondary">You</Badge>}
              </div>
            </div>

            <div className="flex items-center gap-1">
              {comment.is_own_comment ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  aria-label="Delete answer"
                  onClick={async () => {
                    const res = await deleteCommentAction(comment.id, postId)
                    if (res.error) toast.error(res.error)
                    else toast.success("Answer deleted.")
                  }}
                >
                  <Trash2Icon />
                </Button>
              ) : (
                <ReportBlockMenu
                  targetType="comment"
                  targetId={comment.id}
                  targetUserId={comment.author_id}
                  targetLabel="this answer"
                  allowBlock={Boolean(comment.author_id && !comment.is_anonymous)}
                />
              )}
            </div>
          </CardHeader>

          <CardContent className="flex flex-col gap-3">
            <p className="whitespace-pre-wrap wrap-break-word text-sm leading-relaxed">
              {comment.body}
            </p>

            <div className="flex items-center gap-2">
              <VoteButton
                targetType="comment"
                targetId={comment.id}
                postId={postId}
                initialCount={comment.upvotes_count}
                initialHasUpvoted={comment.viewer_has_upvoted}
              />
              {depth === 0 && (
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  onClick={() =>
                    setReplyingToId((prev) => (prev === comment.id ? null : comment.id))
                  }
                >
                  <ReplyIcon data-icon="inline-start" />
                  Reply
                </Button>
              )}
            </div>

            {replyingToId === comment.id && (
              <CommentForm
                postId={postId}
                parentCommentId={comment.id}
                placeholder={`Reply to ${comment.author_full_name}...`}
                onSuccess={() => setReplyingToId(null)}
                onCancel={() => setReplyingToId(null)}
              />
            )}
          </CardContent>
        </Card>

        {replies.length > 0 && (
          <div className="mt-3 flex flex-col gap-3">
            {replies.map((reply) => renderComment(reply, depth + 1))}
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-5">
      <CommentForm postId={postId} />

      <div className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Answers &amp; Discussion ({comments.length})</h2>
        {topLevel.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No answers yet. Be the first PESCE student to help out—publicly or anonymously!
          </p>
        ) : (
          <div className="flex flex-col gap-3">
            {topLevel.map((comment) => renderComment(comment, 0))}
          </div>
        )}
      </div>
    </div>
  )
}
