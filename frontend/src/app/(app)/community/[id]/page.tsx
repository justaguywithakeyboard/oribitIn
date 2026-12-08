import { Suspense } from "react"
import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowLeftIcon, EyeOffIcon } from "lucide-react"

import { CommentThread } from "@/components/community/comment-thread"
import { DeletePostButton } from "@/components/community/delete-post-button"
import { VoteButton } from "@/components/community/vote-button"
import { ReportBlockMenu } from "@/components/safety/report-block-menu"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { requireAuthenticatedProfile } from "@/lib/auth/session"
import { createClient } from "@/lib/supabase/server"
import { getInitials } from "@/lib/utils"

export const metadata: Metadata = {
  title: "Discussion Thread",
}

async function CommunityPostDetailContent({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const [, supabase] = await Promise.all([
    requireAuthenticatedProfile(),
    createClient(),
  ])

  const [{ data: detailRows }, { data: commentRows }] = await Promise.all([
    supabase.rpc("get_community_post_detail", { p_post_id: id }),
    supabase.rpc("get_community_comments", { p_post_id: id }),
  ])

  const post = detailRows?.[0]
  if (!post) notFound()

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Button variant="ghost" size="sm" render={<Link href="/community" />} nativeButton={false}>
          <ArrowLeftIcon data-icon="inline-start" />
          Back to Community
        </Button>
      </div>

      <Card>
        <CardHeader className="flex flex-col gap-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <Avatar className="size-10">
                <AvatarImage
                  src={post.author_avatar_url ?? undefined}
                  alt={post.author_full_name}
                />
                <AvatarFallback>
                  {post.is_anonymous ? "?" : getInitials(post.author_full_name)}
                </AvatarFallback>
              </Avatar>
              <div className="flex flex-col">
                <div className="flex flex-wrap items-center gap-2">
                  {post.is_anonymous || !post.author_username ? (
                    <span className="text-sm font-medium">{post.author_full_name}</span>
                  ) : (
                    <Link
                      href={`/u/${post.author_username}`}
                      className="text-sm font-medium hover:underline"
                    >
                      {post.author_full_name}
                    </Link>
                  )}
                  {post.is_anonymous && (
                    <Badge variant="outline" className="gap-1">
                      <EyeOffIcon className="size-3" />
                      Anonymous
                    </Badge>
                  )}
                  {post.is_own_post && <Badge variant="secondary">Your Post</Badge>}
                </div>
                {!post.is_anonymous && post.author_department && (
                  <span className="text-xs text-muted-foreground">
                    {post.author_department} · Year {post.author_academic_year}
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Badge variant="secondary">{post.category.replace(/_/g, " ")}</Badge>
              {post.is_own_post ? (
                <DeletePostButton postId={post.id} />
              ) : (
                <ReportBlockMenu
                  targetType="post"
                  targetId={post.id}
                  targetUserId={post.author_id}
                  targetLabel="this post"
                  allowBlock={Boolean(post.author_id && !post.is_anonymous)}
                />
              )}
            </div>
          </div>

          <CardTitle className="text-2xl">{post.title}</CardTitle>
        </CardHeader>

        <CardContent className="flex flex-col gap-4">
          <p className="whitespace-pre-wrap wrap-break-word text-sm leading-relaxed">{post.body}</p>
          {post.tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {post.tags.map((tag) => (
                <Badge key={tag} variant="outline">
                  #{tag}
                </Badge>
              ))}
            </div>
          )}
        </CardContent>

        <CardFooter>
          <VoteButton
            targetType="post"
            targetId={post.id}
            postId={post.id}
            initialCount={post.upvotes_count}
            initialHasUpvoted={post.viewer_has_upvoted}
          />
        </CardFooter>
      </Card>

      <CommentThread postId={post.id} comments={commentRows ?? []} />
    </div>
  )
}

export default function CommunityPostPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
      <CommunityPostDetailContent params={params} />
    </Suspense>
  )
}
