import type { DegreeProgram, PostCategory, ProfileVisibility, RecruitmentStatus, ResourceType, TeamCategory } from "@/types/database"

export type SkillEntry = {
  id: string
  slug: string
  name: string
  category?: string
  intent: "has" | "teach" | "learn"
  proficiency: number
}

export type InterestEntry = {
  id: string
  slug: string
  name: string
}

export type MatchProfile = {
  id: string
  username: string
  full_name: string
  avatar_url: string | null
  headline: string | null
  degree_program: DegreeProgram
  department: string
  academic_year: number
  semester: number
  is_mentor: boolean
  mentor_capacity: number
  mentor_headline: string | null
  availability_note: string | null
  visibility: ProfileVisibility
  skills: SkillEntry[]
  interests: InterestEntry[]
  project_count?: number
  active_mentee_count?: number
}

export type MatchTeam = {
  id: string
  leader_id: string
  title: string
  slug: string
  description: string
  category: TeamCategory
  required_skills: string[]
  preferred_experience: string | null
  open_roles: Array<{ role: string; slots: number; filled: number; skills?: string[] }>
  max_members: number
  member_count: number
  recruitment_status: RecruitmentStatus
  target_years: number[]
  cross_department_open: boolean
  event_deadline: string | null
}

export type MatchTeammateListing = {
  id: string
  profile_id: string
  headline: string
  bio: string
  preferred_categories: TeamCategory[]
  skills: string[]
  preferred_roles: string[]
  availability: string | null
  profile?: MatchProfile
}

export type MatchPost = {
  id: string
  title: string
  category: PostCategory
  tags: string[]
  upvotes_count: number
  comments_count: number
  created_at: string
}

export type MatchResource = {
  id: string
  title: string
  resource_type: ResourceType
  category: string
  tags: string[]
  department_relevance: string[]
  bookmarks_count: number
  created_at: string
}

export type MatchReasonCategory =
  | "skill"
  | "interest"
  | "role"
  | "academic"
  | "availability"

export type MatchReason = {
  code: string
  label: string
  category: MatchReasonCategory
  weight: number
}

export type MatchTier = "strong" | "good" | "explore"

export type MatchResult<T> = {
  item: T
  score: number
  tier: MatchTier
  reasons: MatchReason[]
}

export function computeTier(score: number): MatchTier {
  if (score >= 60) return "strong"
  if (score >= 30) return "good"
  return "explore"
}

export function normalizeTag(value: string): string {
  return value.trim().toLowerCase()
}

export function formatListPreview(items: string[], max = 3): string {
  if (items.length <= max) return items.join(", ")
  return `${items.slice(0, max).join(", ")} +${items.length - max} more`
}
