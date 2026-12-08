import { Suspense } from "react"
import type { Metadata } from "next"
import Link from "next/link"
import { EyeOffIcon, MessageCircleIcon, MessagesSquareIcon } from "lucide-react"

import { communitySearchParamsCache } from "@/app/(app)/community/search-params"
import { CommunityFilters } from "@/components/community/community-filters"
import { CreatePostDialog } from "@/components/community/create-post-dialog"
import { VoteButton } from "@/components/community/vote-button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { Skeleton } from "@/components/ui/skeleton"
import { requireAuthenticatedProfile } from "@/lib/auth/session"
import { createClient } from "@/lib/supabase/server"
import { getInitials } from "@/lib/utils"
import type { PostCategory } from "@/types/database"

export const metadata: Metadata = {
  title: "Community Q&A",
}

async function CommunityContent({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const params = await communitySearchParamsCache.parse(searchParams)
  const [, supabase] = await Promise.all([
    requireAuthenticatedProfile(),
    createClient(),
  ])

  const catFilter = params.category !== "all" ? (params.category as PostCategory) : null

  const { data: posts } = await supabase.rpc("get_community_posts", {
    p_search: params.q || null,
    p_category: catFilter,
    p_tag: params.tag || null,
    p_sort: params.sort,
    p_limit: 30,
    p_offset: 0,
  })

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Community Q&amp;A</h1>
          <p className="text-sm text-muted-foreground">
            Ask technical, academic, placement, or hackathon questions—publicly or anonymously.
          </p>
        </div>
        <CreatePostDialog defaultOpen={params.new} />
      </div>

      <CommunityFilters />

      {(posts ?? []).length === 0 ? (
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <MessagesSquareIcon />
            </EmptyMedia>
            <EmptyTitle>No discussions match your filters</EmptyTitle>
            <EmptyDescription>
              Start a new question or clear filters to browse all campus discussions.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <div className="flex flex-col gap-4">
          {(posts ?? []).map((post) => (
            <Card key={post.id}>
              <CardHeader className="flex flex-col gap-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Avatar className="size-7">
                      <AvatarImage
                        src={post.author_avatar_url ?? undefined}
                        alt={post.author_full_name}
                      />
                      <AvatarFallback>
                        {post.is_anonymous ? "?" : getInitials(post.author_full_name)}
                      </AvatarFallback>
                    </Avatar>
                    {post.is_anonymous || !post.author_username ? (
                      <span className="text-xs font-medium">{post.author_full_name}</span>
                    ) : (
                      <Link
                        href={`/u/${post.author_username}`}
                        className="text-xs font-medium hover:underline"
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
                    {!post.is_anonymous && post.author_department && (
                      <span className="text-xs text-muted-foreground">
                        {post.author_department} · Yr {post.author_academic_year}
                      </span>
                    )}
                  </div>
                  <Badge variant="secondary">{post.category.replace(/_/g, " ")}</Badge>
                </div>

                <CardTitle className="text-lg wrap-break-word">
                  <Link href={`/community/${post.id}`} className="hover:underline">
                    {post.title}
                  </Link>
                </CardTitle>
                <CardDescription className="line-clamp-3 whitespace-pre-wrap wrap-break-word">
                  {post.body}
                </CardDescription>
              </CardHeader>

              {post.tags.length > 0 && (
                <CardContent className="flex flex-wrap gap-1.5 pt-0">
                  {post.tags.map((tag) => (
                    <Link key={tag} href={`/community?tag=${encodeURIComponent(tag)}`}>
                      <Badge variant="outline">#{tag}</Badge>
                    </Link>
                  ))}
                </CardContent>
              )}

              <CardFooter className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <VoteButton
                    targetType="post"
                    targetId={post.id}
                    postId={post.id}
                    initialCount={post.upvotes_count}
                    initialHasUpvoted={post.viewer_has_upvoted}
                  />
                  <Button
                    variant="ghost"
                    size="xs"
                    render={<Link href={`/community/${post.id}`} />}
                    nativeButton={false}
                  >
                    <MessageCircleIcon data-icon="inline-start" />
                    {post.comments_count} Answer{post.comments_count === 1 ? "" : "s"}
                  </Button>
                </div>

                <Button
                  variant="outline"
                  size="xs"
                  render={<Link href={`/community/${post.id}`} />}
                  nativeButton={false}
                >
                  Open Thread
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}

export default function CommunityPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
      <CommunityContent searchParams={searchParams} />
    </Suspense>
  )
}
