import Link from "next/link"
import { CompassIcon } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { COLLEGE_SHORT } from "@/lib/constants/pesce"

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-svh flex-col items-center justify-center bg-muted/40 p-4 md:p-8">
      <div className="flex w-full max-w-md flex-col gap-6">
        <div className="flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5 font-semibold tracking-tight">
            <span className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <CompassIcon className="size-5" />
            </span>
            <span className="text-lg">Orbitin</span>
          </Link>
          <Badge variant="secondary">{COLLEGE_SHORT}</Badge>
        </div>
        {children}
      </div>
    </div>
  )
}
