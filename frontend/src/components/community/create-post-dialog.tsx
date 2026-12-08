"use client"

import * as React from "react"
import { EyeOffIcon, PlusIcon } from "lucide-react"
import { toast } from "sonner"

import { createPostAction } from "@/actions/community"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Spinner } from "@/components/ui/spinner"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { POST_CATEGORIES } from "@/lib/constants/pesce"
import type { PostCategory } from "@/types/database"

const categoryItems = POST_CATEGORIES.map((c) => ({ value: c.value, label: c.label }))

export function CreatePostDialog({ defaultOpen = false }: { defaultOpen?: boolean }) {
  const [open, setOpen] = React.useState(defaultOpen)
  const [title, setTitle] = React.useState("")
  const [category, setCategory] = React.useState<PostCategory>("programming")
  const [body, setBody] = React.useState("")
  const [tagsText, setTagsText] = React.useState("")
  const [isAnonymous, setIsAnonymous] = React.useState(false)
  const [pending, setPending] = React.useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setPending(true)
    const res = await createPostAction({
      title,
      body,
      category,
      tags: tagsText
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean)
        .slice(0, 6),
      is_anonymous: isAnonymous,
    })
    if (res?.error) {
      toast.error(res.error)
      setPending(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button size="sm" />}>
        <PlusIcon data-icon="inline-start" />
        Ask / Post
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Start a Community Discussion</DialogTitle>
          <DialogDescription>
            Ask PESCE peers &amp; seniors for advice, share knowledge, or start a discussion.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="post-title">Title / Question</FieldLabel>
              <Input
                id="post-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. How to prepare for 3rd-year summer internships at PESCE?"
                required
              />
            </Field>

            <Field>
              <FieldLabel>Category</FieldLabel>
              <Select
                items={categoryItems}
                value={category}
                onValueChange={(v) => v && setCategory(v as PostCategory)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {categoryItems.map((i) => (
                      <SelectItem key={i.value} value={i.value}>
                        {i.label}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </Field>

            <Field>
              <FieldLabel htmlFor="post-body">Details</FieldLabel>
              <Textarea
                id="post-body"
                rows={5}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Add context, what you've tried, or specific questions..."
                required
              />
            </Field>

            <Field>
              <FieldLabel htmlFor="post-tags">Tags (comma separated, up to 6)</FieldLabel>
              <Input
                id="post-tags"
                value={tagsText}
                onChange={(e) => setTagsText(e.target.value)}
                placeholder="dsa, placements, vtu, internship"
              />
            </Field>

            <Field orientation="horizontal" className="justify-between rounded-lg border p-3">
              <div className="flex flex-col gap-0.5">
                <FieldLabel htmlFor="post-anon">Post anonymously</FieldLabel>
                <FieldDescription>
                  Hides your name, avatar, and profile link from students.
                </FieldDescription>
              </div>
              <Switch id="post-anon" checked={isAnonymous} onCheckedChange={setIsAnonymous} />
            </Field>

            {isAnonymous && (
              <Alert>
                <EyeOffIcon />
                <AlertDescription>
                  Your identity is masked as <strong>Anonymous PESCE Student</strong> across the
                  community. Only moderators retain audit visibility for safety.
                </AlertDescription>
              </Alert>
            )}
          </FieldGroup>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={pending}>
              {pending && <Spinner data-icon="inline-start" />}
              Publish
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
