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
import { TEAM_CATEGORIES } from "@/lib/constants/pesce"

const categoryItems = [
  { value: "all", label: "All Categories" },
  ...TEAM_CATEGORIES.map((c) => ({ value: c.value, label: c.label })),
]

export function TeamUpFilters({
  skills,
}: {
  skills: Array<{ name: string }>
}) {
  const [filters, setFilters] = useQueryStates(
    {
      q: parseAsString.withDefault(""),
      category: parseAsString.withDefault("all"),
      skill: parseAsString.withDefault("all"),
      openOnly: parseAsBoolean.withDefault(true),
    },
    { shallow: false, throttleMs: 250 }
  )

  const skillItems = React.useMemo(
    () => [
      { value: "all", label: "All Skills" },
      ...skills.map((s) => ({ value: s.name, label: s.name })),
    ],
    [skills]
  )

  const hasActive =
    filters.q !== "" ||
    filters.category !== "all" ||
    filters.skill !== "all" ||
    !filters.openOnly

  return (
    <div className="flex flex-col gap-3 rounded-xl border bg-card p-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <InputGroup className="flex-1">
          <InputGroupAddon>
            <SearchIcon />
          </InputGroupAddon>
          <InputGroupInput
            placeholder="Search teams, hackathons, skills, or roles..."
            value={filters.q}
            onChange={(e) => void setFilters({ q: e.target.value || null })}
          />
        </InputGroup>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:w-auto">
          <Select
            items={categoryItems}
            value={filters.category}
            onValueChange={(v) => void setFilters({ category: v && v !== "all" ? v : null })}
          >
            <SelectTrigger className="w-full lg:w-48">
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
            id="teamup-open-only"
            checked={filters.openOnly}
            onCheckedChange={(checked) => void setFilters({ openOnly: checked })}
          />
          <FieldLabel htmlFor="teamup-open-only" className="font-normal">
            Recruiting only
          </FieldLabel>
        </Field>

        {hasActive && (
          <Button
            type="button"
            variant="ghost"
            size="xs"
            onClick={() =>
              void setFilters({ q: null, category: null, skill: null, openOnly: null })
            }
          >
            <XIcon data-icon="inline-start" />
            Clear Filters
          </Button>
        )}
      </div>
    </div>
  )
}
