"use client"

import * as React from "react"
import { SearchIcon, XIcon } from "lucide-react"
import { parseAsBoolean, parseAsString, useQueryStates } from "nuqs"

import { Button } from "@/components/ui/button"
import { Field, FieldLabel } from "@/components/ui/field"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { ACADEMIC_YEARS, PESCE_DEPARTMENTS } from "@/lib/constants/pesce"

type SkillOption = { slug: string; name: string }

const deptItems = [
  { value: "all", label: "All Departments" },
  ...PESCE_DEPARTMENTS.map((d) => ({ value: d.code, label: `${d.code} — ${d.name}` })),
]

const yearItems = [
  { value: "all", label: "All Years" },
  ...ACADEMIC_YEARS.map((y) => ({ value: String(y.value), label: y.label })),
]

export function DiscoverFilters({ skills }: { skills: SkillOption[] }) {
  const [filters, setFilters] = useQueryStates(
    {
      q: parseAsString.withDefault(""),
      dept: parseAsString.withDefault("all"),
      year: parseAsString.withDefault("all"),
      skill: parseAsString.withDefault("all"),
      mentorsOnly: parseAsBoolean.withDefault(false),
    },
    { shallow: false, throttleMs: 250 }
  )

  const skillItems = React.useMemo(
    () => [
      { value: "all", label: "All Skills" },
      ...skills.map((s) => ({ value: s.slug, label: s.name })),
    ],
    [skills]
  )

  const hasActiveFilters =
    filters.q !== "" ||
    filters.dept !== "all" ||
    filters.year !== "all" ||
    filters.skill !== "all" ||
    filters.mentorsOnly

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault()
    void setFilters({ q: filters.q.trim() || null })
  }

  return (
    <div className="flex flex-col gap-3 rounded-xl border bg-card p-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <form onSubmit={handleSearchSubmit} className="flex flex-1 gap-2">
          <InputGroup className="flex-1">
            <InputGroupAddon>
              <SearchIcon />
            </InputGroupAddon>
            <InputGroupInput
              placeholder="Search students by name, skill, or headline..."
              value={filters.q}
              onChange={(e) => {
                const v = e.target.value
                void setFilters({ q: v || null })
              }}
            />
          </InputGroup>
        </form>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 lg:w-auto">
          <Select
            items={deptItems}
            value={filters.dept}
            onValueChange={(v) => void setFilters({ dept: v && v !== "all" ? v : null })}
          >
            <SelectTrigger className="w-full lg:w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {deptItems.map((i) => (
                  <SelectItem key={i.value} value={i.value}>
                    {i.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>

          <Select
            items={yearItems}
            value={filters.year}
            onValueChange={(v) => void setFilters({ year: v && v !== "all" ? v : null })}
          >
            <SelectTrigger className="w-full lg:w-36">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {yearItems.map((i) => (
                  <SelectItem key={i.value} value={i.value}>
                    {i.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>

          <Select
            items={skillItems}
            value={filters.skill}
            onValueChange={(v) => void setFilters({ skill: v && v !== "all" ? v : null })}
          >
            <SelectTrigger className="w-full lg:w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {skillItems.map((i) => (
                  <SelectItem key={i.value} value={i.value}>
                    {i.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Field orientation="horizontal" className="w-auto gap-2">
          <Switch
            id="discover-mentors-only"
            checked={filters.mentorsOnly}
            onCheckedChange={(checked) => void setFilters({ mentorsOnly: checked || null })}
          />
          <FieldLabel htmlFor="discover-mentors-only" className="font-normal">
            Show mentors only
          </FieldLabel>
        </Field>

        {hasActiveFilters && (
          <Button
            type="button"
            variant="ghost"
            size="xs"
            onClick={() => {
              void setFilters({
                q: null,
                dept: null,
                year: null,
                skill: null,
                mentorsOnly: null,
              })
            }}
          >
            <XIcon data-icon="inline-start" />
            Clear Filters
          </Button>
        )}
      </div>
    </div>
  )
}
