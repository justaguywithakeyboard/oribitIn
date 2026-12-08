"use client"

import * as React from "react"
import { CheckIcon, PlusIcon, Trash2Icon } from "lucide-react"
import { toast } from "sonner"

import { deleteTeammateListingAction, upsertTeammateListingAction } from "@/actions/teamup"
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
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { TEAM_CATEGORIES } from "@/lib/constants/pesce"
import type { TeamCategory } from "@/types/database"

type ExistingListing = {
  id: string
  headline: string
  bio: string
  preferred_categories: TeamCategory[]
  skills: string[]
  preferred_roles: string[]
  availability: string | null
  is_active: boolean
}

export function TeammateListingDialog({
  existing,
  skillNames,
}: {
  existing?: ExistingListing | null
  skillNames: string[]
}) {
  const [open, setOpen] = React.useState(false)
  const [headline, setHeadline] = React.useState(existing?.headline ?? "")
  const [bio, setBio] = React.useState(existing?.bio ?? "")
  const [categories, setCategories] = React.useState<TeamCategory[]>(
    existing?.preferred_categories ?? ["hackathon"]
  )
  const [selectedSkills, setSelectedSkills] = React.useState<string[]>(existing?.skills ?? [])
  const [rolesInput, setRolesInput] = React.useState((existing?.preferred_roles ?? []).join(", "))
  const [availability, setAvailability] = React.useState(existing?.availability ?? "")
  const [isActive, setIsActive] = React.useState(existing?.is_active ?? true)
  const [pending, setPending] = React.useState(false)

  function toggleCategory(cat: TeamCategory) {
    setCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    )
  }

  function toggleSkill(skill: string) {
    setSelectedSkills((prev) =>
      prev.includes(skill) ? prev.filter((s) => s !== skill) : [...prev, skill]
    )
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    setPending(true)
    const res = await upsertTeammateListingAction(
      {
        headline,
        bio,
        preferred_categories: categories,
        skills: selectedSkills,
        preferred_roles: rolesInput
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        availability,
        is_active: isActive,
      },
      existing?.id
    )
    setPending(false)
    if (res.error) {
      toast.error(res.error)
      return
    }
    toast.success(existing ? "Teammate listing updated!" : "Looking for Teammates listing posted!")
    setOpen(false)
  }

  async function handleDelete() {
    if (!existing) return
    setPending(true)
    const res = await deleteTeammateListingAction(existing.id)
    setPending(false)
    if (res.error) {
      toast.error(res.error)
      return
    }
    toast.success("Teammate listing removed.")
    setOpen(false)
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant={existing ? "outline" : "secondary"} size="sm" />}>
        <PlusIcon data-icon="inline-start" />
        {existing ? "Edit My Teammate Listing" : "Post Looking for Team"}
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {existing ? "Edit Teammate Listing" : "Post Looking for Teammates"}
          </DialogTitle>
          <DialogDescription>
            Let team leaders know your skills, availability, and the kind of squad you want to join.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSave} className="flex flex-col gap-4">
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="tl-headline">Headline</FieldLabel>
              <Input
                id="tl-headline"
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                placeholder="e.g. 2nd Year CSE Frontend Dev looking for SIH / Hackathon team"
                required
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="tl-bio">About &amp; What You Can Contribute</FieldLabel>
              <Textarea
                id="tl-bio"
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                required
              />
            </Field>
            <Field>
              <FieldLabel>Team Categories Interested In</FieldLabel>
              <div className="flex flex-wrap gap-1.5">
                {TEAM_CATEGORIES.map((cat) => {
                  const active = categories.includes(cat.value)
                  return (
                    <Button
                      key={cat.value}
                      type="button"
                      size="xs"
                      variant={active ? "default" : "outline"}
                      onClick={() => toggleCategory(cat.value)}
                    >
                      {active && <CheckIcon data-icon="inline-start" />}
                      {cat.label}
                    </Button>
                  )
                })}
              </div>
            </Field>
            <Field>
              <FieldLabel>Your Skills</FieldLabel>
              <div className="flex max-h-36 flex-wrap gap-1.5 overflow-y-auto rounded-lg border p-2.5">
                {skillNames.map((skill) => {
                  const active = selectedSkills.includes(skill)
                  return (
                    <Button
                      key={skill}
                      type="button"
                      size="xs"
                      variant={active ? "default" : "outline"}
                      onClick={() => toggleSkill(skill)}
                    >
                      {active && <CheckIcon data-icon="inline-start" />}
                      {skill}
                    </Button>
                  )
                })}
              </div>
            </Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="tl-roles">Preferred Roles</FieldLabel>
                <Input
                  id="tl-roles"
                  value={rolesInput}
                  onChange={(e) => setRolesInput(e.target.value)}
                  placeholder="Frontend, Pitching"
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="tl-avail">Availability</FieldLabel>
                <Input
                  id="tl-avail"
                  value={availability}
                  onChange={(e) => setAvailability(e.target.value)}
                  placeholder="Evenings & Weekends"
                />
              </Field>
            </div>
            <Field orientation="horizontal" className="justify-between rounded-lg border p-3">
              <FieldLabel htmlFor="tl-active">Listing Active</FieldLabel>
              <Switch id="tl-active" checked={isActive} onCheckedChange={setIsActive} />
            </Field>
          </FieldGroup>

          <DialogFooter className="justify-between">
            {existing ? (
              <Button type="button" variant="destructive" size="sm" onClick={handleDelete} disabled={pending}>
                <Trash2Icon data-icon="inline-start" />
                Delete
              </Button>
            ) : (
              <div />
            )}
            <div className="flex gap-2">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={pending}>
                {pending && <Spinner data-icon="inline-start" />}
                Save Listing
              </Button>
            </div>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
