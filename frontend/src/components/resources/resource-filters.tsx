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
import { RESOURCE_TYPES } from "@/lib/constants/pesce"

const typeItems = [
  { value: "all", label: "All Types" },
  ...RESOURCE_TYPES.map((t) => ({ value: t.value, label: t.label })),
]

const difficultyItems = [
  { value: "all", label: "All Levels" },
  { value: "beginner", label: "Beginner" },
  { value: "intermediate", label: "Intermediate" },
  { value: "advanced", label: "Advanced" },
]

export function ResourceFilters() {
  const [filters, setFilters] = useQueryStates(
    {
      q: parseAsString.withDefault(""),
      type: parseAsString.withDefault("all"),
      difficulty: parseAsString.withDefault("all"),
      bookmarked: parseAsBoolean.withDefault(false),
    },
    { shallow: false, throttleMs: 250 }
  )

  const hasActive =
    filters.q !== "" ||
    filters.type !== "all" ||
    filters.difficulty !== "all" ||
    filters.bookmarked

  return (
    <div className="flex flex-col gap-3 rounded-xl border bg-card p-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <InputGroup className="flex-1">
          <InputGroupAddon>
            <SearchIcon />
          </InputGroupAddon>
          <InputGroupInput
            placeholder="Search roadmaps, notes, placement stories, project ideas..."
            value={filters.q}
            onChange={(e) => void setFilters({ q: e.target.value || null })}
          />
        </InputGroup>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:w-auto">
          <Select
            items={typeItems}
            value={filters.type}
            onValueChange={(v) => void setFilters({ type: v && v !== "all" ? v : null })}
          >
            <SelectTrigger className="w-full lg:w-48">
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

          <Select
            items={difficultyItems}
            value={filters.difficulty}
            onValueChange={(v) => void setFilters({ difficulty: v && v !== "all" ? v : null })}
          >
            <SelectTrigger className="w-full lg:w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {difficultyItems.map((i) => (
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
            id="res-bookmarked"
            checked={filters.bookmarked}
            onCheckedChange={(checked) => void setFilters({ bookmarked: checked || null })}
          />
          <FieldLabel htmlFor="res-bookmarked" className="font-normal">
            Saved / Bookmarked only
          </FieldLabel>
        </Field>

        {hasActive && (
          <Button
            type="button"
            variant="ghost"
            size="xs"
            onClick={() =>
              void setFilters({ q: null, type: null, difficulty: null, bookmarked: null })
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
