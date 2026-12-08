import { Suspense } from "react"
import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowLeftIcon, ExternalLinkIcon } from "lucide-react"

import { BookmarkButton } from "@/components/resources/bookmark-button"
import { DeleteResourceButton } from "@/components/resources/delete-resource-button"
import { DownloadAttachmentButton } from "@/components/resources/download-attachment-button"
import { ReportBlockMenu } from "@/components/safety/report-block-menu"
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
import { Separator } from "@/components/ui/separator"
import { Skeleton } from "@/components/ui/skeleton"
import { requireAuthenticatedProfile } from "@/lib/auth/session"
import { createClient } from "@/lib/supabase/server"
import { getInitials } from "@/lib/utils"

export const metadata: Metadata = {
  title: "Resource Details",
}

async function ResourceDetailContent({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const [{ userId }, supabase] = await Promise.all([
    requireAuthenticatedProfile(),
    createClient(),
  ])

  const { data: resource } = await supabase
    .from("learning_resources")
    .select("*")
    .eq("id", id)
    .maybeSingle()

  if (!resource) notFound()

  const [{ data: author }, { data: bookmarkRow }] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, username, full_name, avatar_url, department, academic_year")
      .eq("id", resource.author_id)
      .maybeSingle(),
    supabase
      .from("resource_bookmarks")
      .select("resource_id")
      .eq("profile_id", userId)
      .eq("resource_id", resource.id)
      .maybeSingle(),
  ])

  const isOwner = resource.author_id === userId

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Button variant="ghost" size="sm" render={<Link href="/resources" />} nativeButton={false}>
          <ArrowLeftIcon data-icon="inline-start" />
          Back to Resources
        </Button>
      </div>

      <Card>
        <CardHeader className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="secondary">{resource.resource_type.replace(/_/g, " ")}</Badge>
              <Badge variant="outline">{resource.category}</Badge>
              {resource.difficulty && <Badge variant="outline">{resource.difficulty}</Badge>}
            </div>

            <div className="flex items-center gap-2">
              <BookmarkButton
                resourceId={resource.id}
                initialCount={resource.bookmarks_count}
                initialBookmarked={Boolean(bookmarkRow)}
              />
              {isOwner ? (
                <DeleteResourceButton resourceId={resource.id} />
              ) : (
                <ReportBlockMenu
                  targetType="resource"
                  targetId={resource.id}
                  targetUserId={resource.author_id}
                  targetLabel={resource.title}
                />
              )}
            </div>
          </div>

          <CardTitle className="text-2xl">{resource.title}</CardTitle>
          <CardDescription className="text-sm">{resource.description}</CardDescription>

          {author && (
            <Link
              href={`/u/${author.username}`}
              className="flex w-fit items-center gap-2.5 pt-1 hover:underline"
            >
              <Avatar className="size-7">
                <AvatarImage src={author.avatar_url ?? undefined} alt={author.full_name} />
                <AvatarFallback>{getInitials(author.full_name)}</AvatarFallback>
              </Avatar>
              <span className="text-xs text-muted-foreground">
                Contributed by <strong className="text-foreground">{author.full_name}</strong> ·{" "}
                {author.department} Year {author.academic_year}
              </span>
            </Link>
          )}
        </CardHeader>

        <CardContent className="flex flex-col gap-5">
          <div className="flex flex-wrap gap-3">
            {resource.external_url && (
              <Button
                size="sm"
                render={<a href={resource.external_url} target="_blank" rel="noreferrer" />}
                nativeButton={false}
              >
                Open External Resource
                <ExternalLinkIcon data-icon="inline-end" />
              </Button>
            )}
            {resource.attachment_path && (
              <DownloadAttachmentButton attachmentPath={resource.attachment_path} />
            )}
          </div>

          {resource.content_markdown && (
            <>
              <Separator />
              <div className="whitespace-pre-wrap wrap-break-word rounded-xl border bg-muted/30 p-5 text-sm leading-relaxed">
                {resource.content_markdown}
              </div>
            </>
          )}
        </CardContent>

        {(resource.tags.length > 0 || resource.department_relevance.length > 0) && (
          <CardFooter className="flex flex-wrap gap-2">
            {resource.tags.map((tag) => (
              <Badge key={tag} variant="outline">
                #{tag}
              </Badge>
            ))}
            {resource.department_relevance.map((dept) => (
              <Badge key={dept} variant="secondary">
                {dept}
              </Badge>
            ))}
          </CardFooter>
        )}
      </Card>
    </div>
  )
}

export default function ResourceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
      <ResourceDetailContent params={params} />
    </Suspense>
  )
}
