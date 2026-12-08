import type { DegreeProgram, PostCategory, ResourceType, TeamCategory } from "@/types/database"

export const COLLEGE_NAME = "PES College of Engineering, Mandya"
export const COLLEGE_SHORT = "PESCE Mandya"

export const DEGREE_PROGRAMS: Array<{ value: DegreeProgram; label: string; maxYears: number }> = [
  { value: "BE", label: "B.E.", maxYears: 4 },
  { value: "BTech", label: "B.Tech", maxYears: 4 },
  { value: "MTech", label: "M.Tech", maxYears: 2 },
  { value: "MCA", label: "MCA", maxYears: 2 },
  { value: "MBA", label: "MBA", maxYears: 2 },
  { value: "MSc", label: "M.Sc. (Engg)", maxYears: 2 },
  { value: "PhD", label: "Ph.D.", maxYears: 4 },
]

export const PESCE_DEPARTMENTS = [
  { code: "CSE", name: "Computer Science & Engineering" },
  { code: "ISE", name: "Information Science & Engineering" },
  { code: "AIML", name: "CSE (Artificial Intelligence & ML)" },
  { code: "DS", name: "CSE (Data Science)" },
  { code: "CSBS", name: "Computer Science & Business Systems" },
  { code: "ECE", name: "Electronics & Communication Engineering" },
  { code: "VLSI", name: "VLSI Design & Technology" },
  { code: "EEE", name: "Electrical & Electronics Engineering" },
  { code: "RAI", name: "Robotics & Artificial Intelligence" },
  { code: "ME", name: "Mechanical Engineering" },
  { code: "CV", name: "Civil Engineering" },
  { code: "MCA", name: "Computer Applications (MCA)" },
  { code: "MBA", name: "Management Studies (MBA)" },
] as const

export const ACADEMIC_YEARS = [
  { value: 1, label: "1st Year" },
  { value: 2, label: "2nd Year" },
  { value: 3, label: "3rd Year" },
  { value: 4, label: "4th Year" },
] as const

export const SEMESTERS = [1, 2, 3, 4, 5, 6, 7, 8] as const

export const TEAM_CATEGORIES: Array<{ value: TeamCategory; label: string }> = [
  { value: "hackathon", label: "Hackathon" },
  { value: "competitive_programming", label: "Competitive Programming" },
  { value: "software_project", label: "Software Project" },
  { value: "hardware_project", label: "Hardware Project" },
  { value: "study_group", label: "Study Group" },
  { value: "open_source", label: "Open Source" },
  { value: "other", label: "Other" },
]

export const POST_CATEGORIES: Array<{ value: PostCategory; label: string }> = [
  { value: "programming", label: "Programming" },
  { value: "academics", label: "Academics" },
  { value: "placements", label: "Placements" },
  { value: "internships", label: "Internships" },
  { value: "hackathons", label: "Hackathons" },
  { value: "career_guidance", label: "Career Guidance" },
  { value: "open_source", label: "Open Source" },
  { value: "general", label: "General" },
]

export const RESOURCE_TYPES: Array<{ value: ResourceType; label: string }> = [
  { value: "roadmap", label: "Learning Roadmap" },
  { value: "tutorial", label: "Tutorial" },
  { value: "course", label: "Course" },
  { value: "notes", label: "Study Notes" },
  { value: "interview_experience", label: "Interview / Placement Exp." },
  { value: "project_idea", label: "Project Idea" },
  { value: "documentation", label: "Documentation" },
  { value: "reference", label: "Reference" },
]
