export { cn } from "cn"

export function getInitials(name: string | null | undefined): string {
  if (!name) return "PS"
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return "PS"
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

export function formatYearLabel(year: number): string {
  if (year === 1) return "1st Year"
  if (year === 2) return "2nd Year"
  if (year === 3) return "3rd Year"
  return `${year}th Year`
}
