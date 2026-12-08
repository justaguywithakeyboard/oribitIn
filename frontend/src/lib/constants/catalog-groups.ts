export const SKILL_CATEGORY_ORDER = [
  "Web & Mobile",
  "Languages",
  "CP & Algorithms",
  "AI & Data Science",
  "Cloud & Data",
  "Hardware & VLSI",
  "Core Engineering",
  "Design & Product",
] as const

export const INTEREST_DOMAIN_ORDER = [
  "Building & Competitions",
  "Software, Cloud & Security",
  "AI, Robotics & Hardware",
  "Design & Core Engineering",
  "Academics & Career",
  "Other",
] as const

const INTEREST_SLUG_TO_DOMAIN: Record<string, (typeof INTEREST_DOMAIN_ORDER)[number]> = {
  hackathons: "Building & Competitions",
  "competitive-programming": "Building & Competitions",
  "open-source": "Building & Competitions",
  "startup-building": "Building & Competitions",
  "full-stack-web": "Software, Cloud & Security",
  "mobile-apps": "Software, Cloud & Security",
  "cloud-devops": "Software, Cloud & Security",
  cybersecurity: "Software, Cloud & Security",
  "ai-ml-research": "AI, Robotics & Hardware",
  "robotics-iot": "AI, Robotics & Hardware",
  "vlsi-embedded": "AI, Robotics & Hardware",
  "ui-ux-product": "Design & Core Engineering",
  "core-engineering": "Design & Core Engineering",
  "placements-prep": "Academics & Career",
  "gate-higher-studies": "Academics & Career",
  "study-groups": "Academics & Career",
}

export function getInterestDomain(slug: string): string {
  return INTEREST_SLUG_TO_DOMAIN[slug] ?? "Other"
}
