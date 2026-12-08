import { SparklesIcon } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import type { MatchReason } from "@/lib/matching/types"

export function MatchReasons({
  reasons,
  max = 3,
}: {
  reasons: MatchReason[]
  max?: number
}) {
  if (!reasons || reasons.length === 0) return null

  return (
    <div className="flex min-w-0 flex-col gap-1.5 rounded-lg border bg-muted/40 p-2.5">
      <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
        <SparklesIcon className="size-3.5 shrink-0 text-primary" />
        <span>Why recommended</span>
      </div>
      <div className="flex min-w-0 flex-wrap gap-1.5">
        {reasons.slice(0, max).map((reason) => (
          <Badge
            key={`${reason.code}-${reason.label}`}
            variant="secondary"
            className="text-left font-normal"
          >
            {reason.label}
          </Badge>
        ))}
      </div>
    </div>
  )
}
