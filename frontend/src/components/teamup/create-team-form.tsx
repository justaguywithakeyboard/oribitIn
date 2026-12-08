"use client"

import * as React from "react"
import { CheckIcon, PlusIcon, Trash2Icon } from "lucide-react"
import { toast } from "sonner"

import { createTeamAction } from "@/actions/teamup"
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
import { TEAM_CATEGORIES } from "@/lib/constants/pesce"
import type { TeamCategory } from "@/types/database"

const categoryItems = TEAM_CATEGORIES.map((c) => ({ value: c.value, label: c.label }))

export function CreateTeamForm({ skillNames }: { skillNames: string[] }) {
  const [title, setTitle] = React.useState("")
  const [category, setCategory] = React.useState<TeamCategory>("hackathon")
  const [description, setDescription] = React.useState("")
  const [requiredSkills, setRequiredSkills] = React.useState<string[]>([])
  const [preferredExperience, setPreferredExperience] = React.useState("")
  const [maxMembers, setMaxMembers] = React.useState("4")
  const [crossDept, setCrossDept] = React.useState(true)
  const [deadline, setDeadline] = React.useState("")
  const [roles, setRoles] = React.useState<Array<{ role: string; slots: number; skillsText: string }>>([
    { role: "Full-Stack Developer", slots: 1, skillsText: "React, Next.js" },
  ])
  const [linkLabel, setLinkLabel] = React.useState("")
  const [linkUrl, setLinkUrl] = React.useState("")
  const [pending, setPending] = React.useState(false)

  function toggleSkill(name: string) {
    setRequiredSkills((prev) =>
      prev.includes(name) ? prev.filter((s) => s !== name) : [...prev, name]
    )
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setPending(true)
    const res = await createTeamAction({
      title,
      description,
      category,
      required_skills: requiredSkills,
      preferred_experience: preferredExperience,
      open_roles: roles
        .filter((r) => r.role.trim().length >= 2)
        .map((r) => ({
          role: r.role.trim(),
          slots: r.slots,
          filled: 0,
          skills: r.skillsText
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
        })),
      max_members: Number(maxMembers),
      cross_department_open: crossDept,
      event_deadline: deadline,
      project_links:
        linkLabel.trim() && linkUrl.trim()
          ? [{ label: linkLabel.trim(), url: linkUrl.trim() }]
          : [],
    })
    if (res?.error) {
      toast.error(res.error)
      setPending(false)
    }
  }

  return (
    <Card className="mx-auto w-full max-w-3xl">
      <CardHeader>
        <CardTitle>Create a TeamUp Opportunity</CardTitle>
        <CardDescription>
          Recruit PESCE teammates across branches and years for hackathons, CP, projects, or study groups.
        </CardDescription>
      </CardHeader>

      <form onSubmit={handleSubmit}>
        <CardContent className="flex flex-col gap-5">
          <FieldGroup>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="team-title">Team / Project Title</FieldLabel>
                <Input
                  id="team-title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. SIH Smart Campus Energy Monitor"
                  required
                />
              </Field>

              <Field>
                <FieldLabel>Category</FieldLabel>
                <Select
                  items={categoryItems}
                  value={category}
                  onValueChange={(v) => v && setCategory(v as TeamCategory)}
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
            </div>

            <Field>
              <FieldLabel htmlFor="team-desc">Description &amp; Goals</FieldLabel>
              <Textarea
                id="team-desc"
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Explain what you're building, target hackathon/event, and how the team works..."
                required
              />
            </Field>

            <Field>
              <FieldLabel>Required Skills ({requiredSkills.length} selected)</FieldLabel>
              <div className="flex max-h-44 flex-wrap gap-1.5 overflow-y-auto rounded-lg border p-3">
                {skillNames.map((skill) => {
                  const active = requiredSkills.includes(skill)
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

            <Field>
              <div className="flex items-center justify-between gap-2">
                <FieldLabel>Open Positions</FieldLabel>
                <Button
                  type="button"
                  size="xs"
                  variant="outline"
                  onClick={() =>
                    setRoles((prev) => [...prev, { role: "", slots: 1, skillsText: "" }])
                  }
                >
                  <PlusIcon data-icon="inline-start" />
                  Add Role
                </Button>
              </div>
              <div className="flex flex-col gap-2.5">
                {roles.map((r, idx) => (
                  <div key={idx} className="grid gap-2 rounded-lg border p-3 sm:grid-cols-12">
                    <Input
                      className="sm:col-span-5"
                      placeholder="Role title (e.g. Backend Dev)"
                      value={r.role}
                      onChange={(e) =>
                        setRoles((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, role: e.target.value } : item))
                        )
                      }
                      required
                    />
                    <Input
                      className="sm:col-span-2"
                      type="number"
                      min={1}
                      max={10}
                      value={r.slots}
                      onChange={(e) =>
                        setRoles((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, slots: Number(e.target.value) || 1 } : item
                          )
                        )
                      }
                    />
                    <Input
                      className="sm:col-span-4"
                      placeholder="Role skills (comma sep.)"
                      value={r.skillsText}
                      onChange={(e) =>
                        setRoles((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, skillsText: e.target.value } : item
                          )
                        )
                      }
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label="Remove open role"
                      className="sm:col-span-1"
                      disabled={roles.length === 1}
                      onClick={() => setRoles((prev) => prev.filter((_, i) => i !== idx))}
                    >
                      <Trash2Icon />
                    </Button>
                  </div>
                ))}
              </div>
            </Field>

            <div className="grid gap-4 sm:grid-cols-3">
              <Field>
                <FieldLabel htmlFor="team-max">Max Team Size</FieldLabel>
                <Input
                  id="team-max"
                  type="number"
                  min={2}
                  max={20}
                  value={maxMembers}
                  onChange={(e) => setMaxMembers(e.target.value)}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="team-deadline">Event Deadline (optional)</FieldLabel>
                <Input
                  id="team-deadline"
                  type="date"
                  value={deadline}
                  onChange={(e) => setDeadline(e.target.value)}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="team-exp">Preferred Experience</FieldLabel>
                <Input
                  id="team-exp"
                  value={preferredExperience}
                  onChange={(e) => setPreferredExperience(e.target.value)}
                  placeholder="Beginners welcome!"
                />
              </Field>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="team-link-label">Project / Event Link Label (optional)</FieldLabel>
                <Input
                  id="team-link-label"
                  value={linkLabel}
                  onChange={(e) => setLinkLabel(e.target.value)}
                  placeholder="e.g. GitHub Repo or Devfolio Page"
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="team-link-url">URL (optional)</FieldLabel>
                <Input
                  id="team-link-url"
                  type="url"
                  value={linkUrl}
                  onChange={(e) => setLinkUrl(e.target.value)}
                  placeholder="https://..."
                />
              </Field>
            </div>

            <Field orientation="horizontal" className="justify-between rounded-lg border p-3">
              <div className="flex flex-col gap-0.5">
                <FieldLabel htmlFor="team-cross">Open across all PESCE departments</FieldLabel>
                <FieldDescription>Encourage interdisciplinary teams across branches.</FieldDescription>
              </div>
              <Switch id="team-cross" checked={crossDept} onCheckedChange={setCrossDept} />
            </Field>
          </FieldGroup>
        </CardContent>

        <CardFooter className="pt-4">
          <Button type="submit" disabled={pending}>
            {pending && <Spinner data-icon="inline-start" />}
            Publish Team Opportunity
          </Button>
        </CardFooter>
      </form>
    </Card>
  )
}
