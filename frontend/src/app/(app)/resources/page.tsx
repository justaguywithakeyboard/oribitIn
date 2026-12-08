import { Suspense } from "react"
import type { Metadata } from "next"
import Link from "next/link"
import { ArrowRightIcon, BookOpenIcon, ExternalLinkIcon } from "lucide-react"

import { resourceSearchParamsCache } from "@/app/(app)/resources/search-params"
import { BookmarkButton } from "@/components/resources/bookmark-button"
import { CreateResourceDialog } from "@/components/resources/create-resource-dialog"
import { ResourceFilters } from "@/components/resources/resource-filters"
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
import type { ResourceType } from "@/types/database"

export const metadata: Metadata = {
  title: "Learning Resources",
}

async function ResourcesContent({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const params = await resourceSearchParamsCache.parse(searchParams)
  const [{ userId }, supabase] = await Promise.all([
    requireAuthenticatedProfile(),
    createClient(),
  ])

  const typeFilter = params.type !== "all" ? ([params.type] as ResourceType[]) : null

  const { data: resources } = await supabase.rpc("search_learning_resources", {
    p_search: params.q || null,
    p_types: typeFilter,
    p_category: null,
    p_difficulty: params.difficulty !== "all" ? params.difficulty : null,
    p_only_bookmarked: params.bookmarked,
    p_limit: 36,
    p_offset: 0,
  })

  const authorIds = Array.from(new Set((resources ?? []).map((r) => r.author_id)))
  const { data: authors } =
    authorIds.length > 0
      ? await supabase
          .from("profiles")
          .select("id, username, full_name, department")
          .in("id", authorIds)
      : { data: [] }

  const authorMap = new Map((authors ?? []).map((a) => [a.id, a]))

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Learning Resources</h1>
          <p className="text-sm text-muted-foreground">
            Tutorials, study notes, roadmaps, placement experiences, and project ideas shared by PESCE students.
          </p>
        </div>
        <CreateResourceDialog userId={userId} defaultOpen={params.new} />
      </div>

      <ResourceFilters />

      {(resources ?? []).length === 0 ? (
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <BookOpenIcon />
            </EmptyMedia>
            <EmptyTitle>No learning resources match your filters</EmptyTitle>
            <EmptyDescription>
              Share a study roadmap, placement experience, or clear your filters.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {(resources ?? []).map((res) => {
            const author = authorMap.get(res.author_id)
            return (
              <Card key={res.id} className="flex h-full flex-col">
                <CardHeader>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Badge variant="secondary">{res.resource_type.replace(/_/g, " ")}</Badge>
                    {res.difficulty && <Badge variant="outline">{res.difficulty}</Badge>}
                  </div>
                  <CardTitle className="text-base">
                    <Link href={`/resources/${res.id}`} className="hover:underline">
                      {res.title}
                    </Link>
                  </CardTitle>
                  <CardDescription className="line-clamp-3">{res.description}</CardDescription>
                </CardHeader>

                <CardContent className="flex flex-1 flex-col gap-2.5">
                  <div className="flex flex-wrap gap-1.5">
                    {res.tags.slice(0, 4).map((tag) => (
                      <Badge key={tag} variant="outline">
                        #{tag}
                      </Badge>
                    ))}
                  </div>
                  {author && (
                    <p className="text-xs text-muted-foreground">
                      Shared by{" "}
                      <Link href={`/u/${author.username}`} className="underline underline-offset-2">
                        {author.full_name}
                      </Link>{" "}
                      ({author.department})
                    </p>
                  )}
                </CardContent>

                <CardFooter className="flex flex-wrap items-center justify-between gap-2">
                  <BookmarkButton
                    resourceId={res.id}
                    initialCount={res.bookmarks_count}
                    initialBookmarked={res.viewer_has_bookmarked}
                  />
                  <div className="flex items-center gap-1.5">
                    {res.external_url && (
                      <Button
                        variant="ghost"
                        size="xs"
                        render={<a href={res.external_url} target="_blank" rel="noreferrer" />}
                        nativeButton={false}
                      >
                        Link
                        <ExternalLinkIcon data-icon="inline-end" />
                      </Button>
                    )}
                    <Button
                      variant="outline"
                      size="xs"
                      render={<Link href={`/resources/${res.id}`} />}
                      nativeButton={false}
                    >
                      Open
                      <ArrowRightIcon data-icon="inline-end" />
                    </Button>
                  </div>
                </CardFooter>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default function ResourcesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
      <ResourcesContent searchParams={searchParams} />
    </Suspense>
  )
}
