"use client"

import * as React from "react"
import { CheckIcon, SearchIcon, XIcon } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group"
import {
  INTEREST_DOMAIN_ORDER,
  SKILL_CATEGORY_ORDER,
  getInterestDomain,
} from "@/lib/constants/catalog-groups"
import { cn } from "@/lib/utils"

export type SkillCatalogItem = {
  id: string
  name: string
  category: string
}

export type InterestCatalogItem = {
  id: string
  slug: string
  name: string
}

export function CategorizedSkillPicker({
  skills,
  selectedKeys,
  keyBy = "id",
  onToggle,
  placeholder = "Search skills (e.g. Next.js, C++, Verilog, SolidWorks)...",
  maxHeightClass = "max-h-72",
}: {
  skills: SkillCatalogItem[]
  selectedKeys: string[]
  keyBy?: "id" | "name"
  onToggle: (key: string) => void
  placeholder?: string
  maxHeightClass?: string
}) {
  const [query, setQuery] = React.useState("")
  const [activeDomain, setActiveDomain] = React.useState<string>("all")

  const selectedSet = React.useMemo(() => new Set(selectedKeys), [selectedKeys])

  const categories = React.useMemo(() => {
    const present = new Set(skills.map((s) => s.category || "Other"))
    const ordered: string[] = SKILL_CATEGORY_ORDER.filter((c) => present.has(c))
    for (const c of Array.from(present).sort()) {
      if (!ordered.includes(c)) ordered.push(c)
    }
    return ordered
  }, [skills])

  const selectedCountByCategory = React.useMemo(() => {
    const counts = new Map<string, number>()
    for (const skill of skills) {
      const key = keyBy === "name" ? skill.name : skill.id
      if (selectedSet.has(key)) {
        const cat = skill.category || "Other"
        counts.set(cat, (counts.get(cat) ?? 0) + 1)
      }
    }
    return counts
  }, [skills, keyBy, selectedSet])

  const grouped = React.useMemo(() => {
    const q = query.trim().toLowerCase()
    const map = new Map<string, SkillCatalogItem[]>()

    for (const skill of skills) {
      const cat = skill.category || "Other"
      if (activeDomain !== "all" && cat !== activeDomain) continue
      if (
        q &&
        !skill.name.toLowerCase().includes(q) &&
        !cat.toLowerCase().includes(q)
      ) {
        continue
      }
      const list = map.get(cat) ?? []
      list.push(skill)
      map.set(cat, list)
    }

    return categories
      .filter((c) => map.has(c))
      .map((c) => ({ category: c, items: map.get(c)! }))
  }, [skills, categories, activeDomain, query])

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <InputGroup>
        <InputGroupAddon>
          <SearchIcon />
        </InputGroupAddon>
        <InputGroupInput
          placeholder={placeholder}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        {query && (
          <InputGroupAddon align="inline-end">
            <InputGroupButton
              type="button"
              size="icon-xs"
              aria-label="Clear skill search"
              onClick={() => setQuery("")}
            >
              <XIcon />
            </InputGroupButton>
          </InputGroupAddon>
        )}
      </InputGroup>

      {/* Domain filter strip */}
      <div className="flex max-w-full gap-1.5 overflow-x-auto scrollbar-none pb-0.5">
        <Button
          type="button"
          size="xs"
          variant={activeDomain === "all" ? "default" : "outline"}
          onClick={() => setActiveDomain("all")}
        >
          All Domains
        </Button>
        {categories.map((cat) => {
          const count = selectedCountByCategory.get(cat) ?? 0
          return (
            <Button
              key={cat}
              type="button"
              size="xs"
              variant={activeDomain === cat ? "default" : "outline"}
              onClick={() => setActiveDomain((prev) => (prev === cat ? "all" : cat))}
            >
              <span>{cat}</span>
              {count > 0 && (
                <Badge
                  variant={activeDomain === cat ? "secondary" : "default"}
                  className="ml-0.5 px-1.5 py-0 text-[10px]"
                >
                  {count}
                </Badge>
              )}
            </Button>
          )
        })}
      </div>

      {/* Categorized skill groups */}
      <div
        className={cn(
          "flex flex-col gap-4 overflow-y-auto rounded-lg border p-3",
          maxHeightClass
        )}
      >
        {grouped.length === 0 ? (
          <Empty className="py-4">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <SearchIcon />
              </EmptyMedia>
              <EmptyTitle>No matching skills</EmptyTitle>
              <EmptyDescription>
                Try another keyword or switch back to All Domains.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          grouped.map((group) => {
            const groupSelected = selectedCountByCategory.get(group.category) ?? 0
            return (
              <div key={group.category} className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                    {group.category}
                  </span>
                  {groupSelected > 0 && (
                    <span className="text-xs text-primary font-medium">
                      {groupSelected} selected
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {group.items.map((skill) => {
                    const key = keyBy === "name" ? skill.name : skill.id
                    const active = selectedSet.has(key)
                    return (
                      <Button
                        key={skill.id}
                        type="button"
                        size="xs"
                        variant={active ? "default" : "outline"}
                        onClick={() => onToggle(key)}
                      >
                        {active && <CheckIcon data-icon="inline-start" />}
                        {skill.name}
                      </Button>
                    )
                  })}
                </div>
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}

export function CategorizedInterestPicker({
  interests,
  selectedIds,
  onToggle,
}: {
  interests: InterestCatalogItem[]
  selectedIds: string[]
  onToggle: (id: string) => void
}) {
  const selectedSet = React.useMemo(() => new Set(selectedIds), [selectedIds])

  const grouped = React.useMemo(() => {
    const map = new Map<string, InterestCatalogItem[]>()
    for (const interest of interests) {
      const domain = getInterestDomain(interest.slug)
      const list = map.get(domain) ?? []
      list.push(interest)
      map.set(domain, list)
    }

    return INTEREST_DOMAIN_ORDER.filter((d) => map.has(d)).map((d) => ({
      domain: d,
      items: map.get(d)!,
    }))
  }, [interests])

  return (
    <div className="flex flex-col gap-4 rounded-lg border p-3">
      {grouped.map((group) => {
        const selectedCount = group.items.filter((i) => selectedSet.has(i.id)).length
        return (
          <div key={group.domain} className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                {group.domain}
              </span>
              {selectedCount > 0 && (
                <span className="text-xs font-medium text-primary">
                  {selectedCount} selected
                </span>
              )}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {group.items.map((interest) => {
                const active = selectedSet.has(interest.id)
                return (
                  <Button
                    key={interest.id}
                    type="button"
                    size="xs"
                    variant={active ? "default" : "outline"}
                    onClick={() => onToggle(interest.id)}
                  >
                    {active && <CheckIcon data-icon="inline-start" />}
                    {interest.name}
                  </Button>
                )
              })}
            </div>
          </div>
        )
      })}
    </div>
  )
}
