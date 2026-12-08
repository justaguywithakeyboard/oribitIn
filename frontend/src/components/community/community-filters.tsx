"use client"

import * as React from "react"
import { SearchIcon, XIcon } from "lucide-react"
import { parseAsString, useQueryStates } from "nuqs"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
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
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { POST_CATEGORIES } from "@/lib/constants/pesce"

const categoryItems = [
  { value: "all", label: "All Categories" },
  ...POST_CATEGORIES.map((c) => ({ value: c.value, label: c.label })),
]

export function CommunityFilters() {
  const [filters, setFilters] = useQueryStates(
    {
      q: parseAsString.withDefault(""),
      category: parseAsString.withDefault("all"),
      tag: parseAsString.withDefault(""),
      sort: parseAsString.withDefault("latest"),
    },
    { shallow: false, throttleMs: 250 }
  )

  const hasActive =
    filters.q !== "" ||
    filters.category !== "all" ||
    filters.tag !== "" ||
    filters.sort !== "latest"

  return (
    <div className="flex flex-col gap-3 rounded-xl border bg-card p-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <InputGroup className="flex-1">
          <InputGroupAddon>
            <SearchIcon />
          </InputGroupAddon>
          <InputGroupInput
            placeholder="Search questions, placements, coding, academics..."
            value={filters.q}
            onChange={(e) => void setFilters({ q: e.target.value || null })}
          />
        </InputGroup>

        <Select
          items={categoryItems}
          value={filters.category}
          onValueChange={(v) => void setFilters({ category: v && v !== "all" ? v : null })}
        >
          <SelectTrigger className="w-full lg:w-52">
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
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <ToggleGroup
          value={[filters.sort]}
          onValueChange={(vals) => {
            const next = vals[0]
            if (next) void setFilters({ sort: next === "latest" ? null : next })
          }}
          spacing={2}
        >
          <ToggleGroupItem value="latest">Latest</ToggleGroupItem>
          <ToggleGroupItem value="top">Top Upvoted</ToggleGroupItem>
          <ToggleGroupItem value="unanswered">Unanswered</ToggleGroupItem>
        </ToggleGroup>

        <div className="flex items-center gap-2">
          {filters.tag && (
            <Badge variant="secondary" className="gap-1">
              #{filters.tag}
              <button
                type="button"
                aria-label="Clear tag filter"
                onClick={() => void setFilters({ tag: null })}
              >
                <XIcon className="size-3" />
              </button>
            </Badge>
          )}

          {hasActive && (
            <Button
              type="button"
              variant="ghost"
              size="xs"
              onClick={() => void setFilters({ q: null, category: null, tag: null, sort: null })}
            >
              <XIcon data-icon="inline-start" />
              Clear
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}
