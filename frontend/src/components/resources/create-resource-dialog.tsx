"use client"

import * as React from "react"
import { CheckIcon, PlusIcon, UploadIcon } from "lucide-react"
import { toast } from "sonner"

import { createResourceAction } from "@/actions/resources"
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
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field"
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
import { Textarea } from "@/components/ui/textarea"
import { PESCE_DEPARTMENTS, RESOURCE_TYPES } from "@/lib/constants/pesce"
import { createClient } from "@/lib/supabase/client"
import type { ResourceType } from "@/types/database"

const typeItems = RESOURCE_TYPES.map((t) => ({ value: t.value, label: t.label }))
const diffItems = [
  { value: "beginner", label: "Beginner" },
  { value: "intermediate", label: "Intermediate" },
  { value: "advanced", label: "Advanced" },
]

export function CreateResourceDialog({
  userId,
  defaultOpen = false,
}: {
  userId: string
  defaultOpen?: boolean
}) {
  const [open, setOpen] = React.useState(defaultOpen)
  const [title, setTitle] = React.useState("")
  const [description, setDescription] = React.useState("")
  const [resourceType, setResourceType] = React.useState<ResourceType>("roadmap")
  const [category, setCategory] = React.useState("Placements & DSA")
  const [difficulty, setDifficulty] = React.useState<"beginner" | "intermediate" | "advanced">(
    "beginner"
  )
  const [tagsText, setTagsText] = React.useState("")
  const [externalUrl, setExternalUrl] = React.useState("")
  const [markdown, setMarkdown] = React.useState("")
  const [selectedDepts, setSelectedDepts] = React.useState<string[]>([])
  const [attachmentPath, setAttachmentPath] = React.useState("")
  const [uploading, setUploading] = React.useState(false)
  const [pending, setPending] = React.useState(false)

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 15 * 1024 * 1024) {
      toast.error("File must be 15 MB or smaller.")
      return
    }
    setUploading(true)
    try {
      const supabase = createClient()
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_")
      const path = `${userId}/${Date.now()}-${safeName}`
      const { error } = await supabase.storage.from("resource-files").upload(path, file)
      if (error) {
        toast.error(error.message)
      } else {
        setAttachmentPath(path)
        toast.success(`Attached ${file.name}`)
      }
    } finally {
      setUploading(false)
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setPending(true)
    const res = await createResourceAction({
      title,
      description,
      resource_type: resourceType,
      category,
      tags: tagsText
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean)
        .slice(0, 8),
      external_url: externalUrl,
      attachment_path: attachmentPath,
      content_markdown: markdown,
      difficulty,
      department_relevance: selectedDepts,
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
        Share Resource
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Contribute a Learning Resource</DialogTitle>
          <DialogDescription>
            Share notes, roadmaps, placement experiences, tutorials, or project ideas with PESCE peers.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="res-title">Title</FieldLabel>
              <Input
                id="res-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. PESCE 4-Year DSA & Placement Roadmap"
                required
              />
            </Field>

            <div className="grid gap-3 sm:grid-cols-3">
              <Field>
                <FieldLabel>Type</FieldLabel>
                <Select
                  items={typeItems}
                  value={resourceType}
                  onValueChange={(v) => v && setResourceType(v as ResourceType)}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {typeItems.map((i) => (
                        <SelectItem key={i.value} value={i.value}>
                          {i.label}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </Field>

              <Field>
                <FieldLabel htmlFor="res-cat">Topic Category</FieldLabel>
                <Input
                  id="res-cat"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  required
                />
              </Field>

              <Field>
                <FieldLabel>Difficulty</FieldLabel>
                <Select
                  items={diffItems}
                  value={difficulty}
                  onValueChange={(v) =>
                    v && setDifficulty(v as "beginner" | "intermediate" | "advanced")
                  }
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {diffItems.map((i) => (
                        <SelectItem key={i.value} value={i.value}>
                          {i.label}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </Field>
            </div>

            <Field>
              <FieldLabel htmlFor="res-desc">Summary</FieldLabel>
              <Textarea
                id="res-desc"
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Briefly summarize what students will gain from this resource..."
                required
              />
            </Field>

            <Field>
              <FieldLabel htmlFor="res-url">External Link (optional)</FieldLabel>
              <Input
                id="res-url"
                type="url"
                value={externalUrl}
                onChange={(e) => setExternalUrl(e.target.value)}
                placeholder="https://..."
              />
            </Field>

            <Field>
              <FieldLabel htmlFor="res-md">Full Roadmap / Notes / Experience (optional)</FieldLabel>
              <Textarea
                id="res-md"
                rows={5}
                value={markdown}
                onChange={(e) => setMarkdown(e.target.value)}
                placeholder="Write a step-by-step roadmap, interview breakdown, or study guide..."
              />
            </Field>

            <Field>
              <FieldLabel htmlFor="res-file">Attach PDF / Notes File (optional, max 15 MB)</FieldLabel>
              <div className="flex flex-wrap items-center gap-2">
                <Input
                  id="res-file"
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg,.webp,.md,.txt"
                  onChange={handleFileUpload}
                  disabled={uploading}
                />
                {uploading && <Spinner />}
              </div>
              {attachmentPath && (
                <FieldDescription className="flex items-center gap-1">
                  <UploadIcon className="size-3.5" />
                  Uploaded: {attachmentPath.split("/").pop()}
                </FieldDescription>
              )}
            </Field>

            <Field>
              <FieldLabel htmlFor="res-tags">Tags (comma separated)</FieldLabel>
              <Input
                id="res-tags"
                value={tagsText}
                onChange={(e) => setTagsText(e.target.value)}
                placeholder="dsa, placements, vlsi, nextjs"
              />
            </Field>

            <Field>
              <FieldLabel>Relevant PESCE Departments (optional)</FieldLabel>
              <div className="flex flex-wrap gap-1.5">
                {PESCE_DEPARTMENTS.map((dept) => {
                  const active = selectedDepts.includes(dept.code)
                  return (
                    <Button
                      key={dept.code}
                      type="button"
                      size="xs"
                      variant={active ? "default" : "outline"}
                      onClick={() =>
                        setSelectedDepts((prev) =>
                          prev.includes(dept.code)
                            ? prev.filter((c) => c !== dept.code)
                            : [...prev, dept.code]
                        )
                      }
                    >
                      {active && <CheckIcon data-icon="inline-start" />}
                      {dept.code}
                    </Button>
                  )
                })}
              </div>
            </Field>
          </FieldGroup>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={pending || uploading}>
              {pending && <Spinner data-icon="inline-start" />}
              Publish Resource
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
