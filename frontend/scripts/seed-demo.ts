/**
 * Remote-safe demo seed script for Orbitin (PESCE Mandya).
 * Uses Supabase Auth Admin API (SUPABASE_SERVICE_ROLE_KEY) so it works
 * directly against a hosted Free-tier Supabase project without Docker.
 *
 * Usage:
 *   cd frontend && pnpm seed:demo
 */

import { readFileSync, existsSync } from "node:fs"
import { resolve } from "node:path"
import { createClient } from "@supabase/supabase-js"

function loadEnvFile() {
  const candidates = [
    resolve(process.cwd(), ".env.local"),
    resolve(process.cwd(), ".env"),
  ]
  for (const file of candidates) {
    if (!existsSync(file)) continue
    const lines = readFileSync(file, "utf8").split(/\r?\n/)
    for (const line of lines) {
      const trimmed = line.trim()
      if (!trimmed || trimmed.startsWith("#")) continue
      const eq = trimmed.indexOf("=")
      if (eq === -1) continue
      const key = trimmed.slice(0, eq).trim()
      const val = trimmed.slice(eq + 1).trim().replace(/^['"]|['"]$/g, "")
      if (!(key in process.env)) {
        process.env[key] = val
      }
    }
  }
}

loadEnvFile()

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
  console.error(
    "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in frontend/.env.local"
  )
  process.exit(1)
}

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
})

const DEMO_PASSWORD = "OrbitinDemo@2026"

type DemoUserSpec = {
  email: string
  username: string
  full_name: string
  headline: string
  bio: string
  degree_program: "BE" | "BTech" | "MTech" | "MCA" | "MBA" | "MSc" | "PhD"
  department: string
  academic_year: number
  semester: number
  role?: "student" | "moderator" | "admin"
  is_mentor: boolean
  mentor_capacity?: number
  mentor_headline?: string
  availability_note?: string
  github_url?: string
  linkedin_url?: string
  teachSkills: string[]
  hasSkills?: string[]
  learnSkills: string[]
  interests: string[]
}

const DEMO_USERS: DemoUserSpec[] = [
  {
    email: "aarav.cse@orbitin.demo",
    username: "aarav-gowda",
    full_name: "Aarav Gowda",
    headline: "4th Year CSE · CP Lead & Backend Mentor",
    bio: "Solving DSA problems, building distributed backends in Go & PostgreSQL, and helping juniors prep for product internships.",
    degree_program: "BE",
    department: "CSE",
    academic_year: 4,
    semester: 7,
    role: "moderator",
    is_mentor: true,
    mentor_capacity: 4,
    mentor_headline: "DSA, System Design, Backend APIs, and Internship Prep",
    availability_note: "Mon/Wed/Sat evenings after 6 PM",
    github_url: "https://github.com/aarav-pesce",
    teachSkills: ["cpp", "dsa", "competitive-programming", "go", "postgresql", "system-design"],
    learnSkills: ["rust", "docker"],
    interests: ["competitive-programming", "placements-prep", "open-source"],
  },
  {
    email: "diya.ise@orbitin.demo",
    username: "diya-kulkarni",
    full_name: "Diya Kulkarni",
    headline: "3rd Year ISE · Full-Stack & Open Source",
    bio: "Shipping Next.js + Supabase apps and contributing to TypeScript tooling. Always down for 24-hour hackathons.",
    degree_program: "BE",
    department: "ISE",
    academic_year: 3,
    semester: 5,
    is_mentor: true,
    mentor_capacity: 3,
    mentor_headline: "React, Next.js, TypeScript, and Hackathon Prototyping",
    availability_note: "Weekends & Tue/Thu afternoons",
    github_url: "https://github.com/diya-pesce",
    teachSkills: ["typescript", "react", "nextjs", "tailwindcss", "supabase"],
    learnSkills: ["system-design", "docker"],
    interests: ["hackathons", "full-stack-web", "open-source"],
  },
  {
    email: "rohan.cse@orbitin.demo",
    username: "rohan-shetty",
    full_name: "Rohan Shetty",
    headline: "2nd Year CSE · Web Dev & UI Engineering",
    bio: "Started building full-stack web apps in Sem 2. Happy to mentor 1st-year students getting started with Git, React, and Tailwind!",
    degree_program: "BE",
    department: "CSE",
    academic_year: 2,
    semester: 3,
    is_mentor: true,
    mentor_capacity: 3,
    mentor_headline: "Beginner Web Dev, Git/GitHub, and First Hackathon Projects",
    availability_note: "Daily 7–9 PM",
    teachSkills: ["javascript", "react", "tailwindcss", "git"],
    learnSkills: ["dsa", "postgresql", "nextjs"],
    interests: ["hackathons", "full-stack-web", "ui-ux-product"],
  },
  {
    email: "sneha.aiml@orbitin.demo",
    username: "sneha-rao",
    full_name: "Sneha Rao",
    headline: "1st Year CSE (AI & ML) · Eager to Learn & Build",
    bio: "New to PESCE Mandya! Looking for seniors to guide me in C++, DSA, and joining my first beginner-friendly hackathon team.",
    degree_program: "BE",
    department: "AIML",
    academic_year: 1,
    semester: 1,
    is_mentor: false,
    hasSkills: ["c", "python"],
    teachSkills: [],
    learnSkills: ["cpp", "dsa", "react", "nextjs", "git", "machine-learning"],
    interests: ["hackathons", "full-stack-web", "ai-ml-research", "study-groups"],
  },
  {
    email: "karthik.ece@orbitin.demo",
    username: "karthik-nair",
    full_name: "Karthik Nair",
    headline: "3rd Year ECE · Embedded Systems, ESP32 & VLSI",
    bio: "Designing IoT sensor nodes and Verilog modules. Looking for software teammates for hardware + software hackathons.",
    degree_program: "BE",
    department: "ECE",
    academic_year: 3,
    semester: 5,
    is_mentor: true,
    mentor_capacity: 3,
    mentor_headline: "Embedded C, ESP32, KiCad PCB, and Verilog Fundamentals",
    availability_note: "Fri evenings & Sundays",
    teachSkills: ["embedded-c", "arduino-esp32", "verilog", "pcb-design"],
    learnSkills: ["nextjs", "docker"],
    interests: ["hackathons", "robotics-iot", "vlsi-embedded"],
  },
  {
    email: "ananya.rai@orbitin.demo",
    username: "ananya-hegde",
    full_name: "Ananya Hegde",
    headline: "2nd Year Robotics & AI · ROS 2 & Computer Vision",
    bio: "Building autonomous rover perception pipelines with PyTorch & OpenCV.",
    degree_program: "BE",
    department: "RAI",
    academic_year: 2,
    semester: 3,
    is_mentor: true,
    mentor_capacity: 2,
    mentor_headline: "Python, OpenCV, and Getting Started with Robotics",
    teachSkills: ["python", "computer-vision", "ros2"],
    learnSkills: ["cpp", "pytorch"],
    interests: ["robotics-iot", "ai-ml-research", "hackathons"],
  },
  {
    email: "vikram.me@orbitin.demo",
    username: "vikram-desai",
    full_name: "Vikram Desai",
    headline: "4th Year Mechanical · SolidWorks, ANSYS & SAE Baja",
    bio: "Chassis & thermal simulation lead. Happy to collaborate on interdisciplinary hardware builds.",
    degree_program: "BE",
    department: "ME",
    academic_year: 4,
    semester: 7,
    is_mentor: true,
    mentor_capacity: 2,
    mentor_headline: "CAD/SolidWorks, Mechanical Prototyping & Hardware Hackathons",
    teachSkills: ["solidworks", "ansys", "autocad"],
    learnSkills: ["python", "arduino-esp32"],
    interests: ["core-engineering", "robotics-iot", "hackathons"],
  },
  {
    email: "meera.mca@orbitin.demo",
    username: "meera-joshi",
    full_name: "Meera Joshi",
    headline: "MCA 2nd Year · Cloud, Docker & FastAPI",
    bio: "Deploying containerized APIs and ML services. Looking to mentor juniors and team up for AI/Cloud hackathons.",
    degree_program: "MCA",
    department: "MCA",
    academic_year: 2,
    semester: 3,
    is_mentor: true,
    mentor_capacity: 3,
    mentor_headline: "Docker, Linux, FastAPI, and Backend Deployment",
    teachSkills: ["python", "fastapi", "docker", "linux", "postgresql"],
    learnSkills: ["aws", "nextjs"],
    interests: ["cloud-devops", "hackathons", "placements-prep"],
  },
]

async function ensureDemoUser(spec: DemoUserSpec): Promise<string> {
  const { data: existingList } = await supabase.auth.admin.listUsers({ page: 1, perPage: 200 })
  const existing = existingList?.users.find((u) => u.email === spec.email)

  let userId: string
  if (existing) {
    userId = existing.id
  } else {
    const { data, error } = await supabase.auth.admin.createUser({
      email: spec.email,
      password: DEMO_PASSWORD,
      email_confirm: true,
      user_metadata: { full_name: spec.full_name },
    })
    if (error || !data.user) {
      throw new Error(`Failed creating user ${spec.email}: ${error?.message}`)
    }
    userId = data.user.id
  }

  const { error: profileErr } = await supabase
    .from("profiles")
    .update({
      username: spec.username,
      full_name: spec.full_name,
      headline: spec.headline,
      bio: spec.bio,
      degree_program: spec.degree_program,
      department: spec.department,
      academic_year: spec.academic_year,
      semester: spec.semester,
      role: spec.role ?? "student",
      is_mentor: spec.is_mentor,
      mentor_capacity: spec.mentor_capacity ?? 3,
      mentor_headline: spec.mentor_headline ?? null,
      availability_note: spec.availability_note ?? null,
      github_url: spec.github_url ?? null,
      linkedin_url: spec.linkedin_url ?? null,
      onboarding_completed: true,
    })
    .eq("id", userId)

  if (profileErr) {
    throw new Error(`Failed updating profile ${spec.username}: ${profileErr.message}`)
  }

  return userId
}

async function main() {
  console.log("Seeding Orbitin PESCE Mandya demo dataset...")

  const { data: skillsCatalog, error: skillsErr } = await supabase
    .from("skills_catalog")
    .select("id, slug")
  if (skillsErr || !skillsCatalog?.length) {
    throw new Error("skills_catalog is empty — run `supabase db push` with migration 0009 first.")
  }

  const { data: interestsCatalog } = await supabase
    .from("interests_catalog")
    .select("id, slug")

  const skillBySlug = new Map(skillsCatalog.map((s) => [s.slug, s.id]))
  const interestBySlug = new Map((interestsCatalog ?? []).map((i) => [i.slug, i.id]))

  const userIds: Record<string, string> = {}

  for (const spec of DEMO_USERS) {
    const id = await ensureDemoUser(spec)
    userIds[spec.username] = id

    const skillRows: Array<{ profile_id: string; skill_id: string; intent: string; proficiency: number }> = []
    for (const slug of spec.teachSkills) {
      const sid = skillBySlug.get(slug)
      if (sid) skillRows.push({ profile_id: id, skill_id: sid, intent: "teach", proficiency: 5 })
    }
    for (const slug of spec.hasSkills ?? []) {
      const sid = skillBySlug.get(slug)
      if (sid) skillRows.push({ profile_id: id, skill_id: sid, intent: "has", proficiency: 3 })
    }
    for (const slug of spec.learnSkills) {
      const sid = skillBySlug.get(slug)
      if (sid) skillRows.push({ profile_id: id, skill_id: sid, intent: "learn", proficiency: 1 })
    }

    if (skillRows.length > 0) {
      await supabase
        .from("profile_skills")
        .upsert(skillRows, { onConflict: "profile_id,skill_id,intent" })
    }

    const interestRows = spec.interests
      .map((slug) => interestBySlug.get(slug))
      .filter((iid): iid is string => Boolean(iid))
      .map((interest_id) => ({ profile_id: id, interest_id }))

    if (interestRows.length > 0) {
      await supabase
        .from("profile_interests")
        .upsert(interestRows, { onConflict: "profile_id,interest_id" })
    }
  }

  // Seed Teams idempotently via slug
  const teamsData = [
    {
      leader_id: userIds["karthik-nair"],
      title: "SIH Smart Campus Energy Monitor",
      slug: "sih-smart-campus-energy",
      description:
        "Interdisciplinary Smart India Hackathon team building ESP32 sub-metering nodes + a real-time Next.js energy analytics dashboard for PESCE hostels.",
      category: "hardware_project",
      required_skills: ["Embedded C", "Next.js", "TypeScript", "PostgreSQL"],
      preferred_experience: "Looking for 1 frontend developer and 1 backend/ML student; beginners welcome if committed.",
      open_roles: [
        { role: "Frontend Dashboard Dev", slots: 1, filled: 0, skills: ["Next.js", "TypeScript", "Tailwind CSS"] },
        { role: "Backend & Anomaly Alerts", slots: 1, filled: 0, skills: ["Python", "PostgreSQL"] },
      ],
      max_members: 5,
      recruitment_status: "open",
      cross_department_open: true,
    },
    {
      leader_id: userIds["aarav-gowda"],
      title: "PESCE ICPC & CP Div-2 Squad",
      slug: "pesce-icpc-div2-squad",
      description:
        "Weekly 2-hour virtual Codeforces/AtCoder contests + post-contest upsolving sessions for PESCE students.",
      category: "competitive_programming",
      required_skills: ["C++", "Data Structures & Algorithms", "Competitive Programming"],
      preferred_experience: "Comfortable with basic STL / loops; consistent weekly attendance.",
      open_roles: [{ role: "Contest Teammate", slots: 2, filled: 0, skills: ["C++", "Data Structures & Algorithms"] }],
      max_members: 4,
      recruitment_status: "open",
      cross_department_open: true,
    },
    {
      leader_id: userIds["diya-kulkarni"],
      title: "Mandya Transit & Campus Bus PWA",
      slug: "mandya-transit-pwa",
      description:
        "Open-source progressive web app helping PESCE day-scholars coordinate bus timings, carpools, and route updates.",
      category: "hackathon",
      required_skills: ["Next.js", "TypeScript", "Supabase", "UI/UX & Figma"],
      preferred_experience: "Great fit for 1st/2nd year builders wanting real production experience.",
      open_roles: [
        { role: "UI/UX Designer", slots: 1, filled: 0, skills: ["UI/UX & Figma", "Tailwind CSS"] },
        { role: "Full-Stack Contributor", slots: 1, filled: 0, skills: ["Next.js", "Supabase"] },
      ],
      max_members: 4,
      recruitment_status: "open",
      cross_department_open: true,
    },
  ]

  await supabase.from("teams").upsert(teamsData, { onConflict: "slug" })

  // Seed sample Community Posts if empty
  const { count: postCount } = await supabase
    .from("community_posts")
    .select("*", { count: "exact", head: true })

  if ((postCount ?? 0) === 0) {
    await supabase.from("community_posts").insert([
      {
        author_id: userIds["aarav-gowda"],
        title: "How to balance VTU internals & Codeforces prep in 3rd/4th semester?",
        body: "Many juniors ask how to manage semester exams alongside DSA. Here is our PESCE CP club weekly rhythm: 30 mins daily POTD, 1 virtual contest on Sunday morning, and dedicated notes sprints 10 days before internals.",
        category: "programming",
        tags: ["dsa", "competitive-programming", "study-plan"],
        is_anonymous: false,
      },
      {
        author_id: userIds["sneha-rao"],
        title: "Do we need strong math or DSA first to get into AI/ML projects in 1st year?",
        body: "I keep seeing PyTorch everywhere—should I finish DSA basics first or start small ML projects simultaneously? Honest advice appreciated!",
        category: "career_guidance",
        tags: ["aiml", "1st-year", "roadmap"],
        is_anonymous: true,
      },
      {
        author_id: userIds["diya-kulkarni"],
        title: "Looking for PESCE teammates for upcoming 24-hour Bengaluru Hackathons",
        body: "Planning to travel as a PESCE contingent next month. Drop your tech stack or check TeamUp if you want to form a squad!",
        category: "hackathons",
        tags: ["hackathons", "bengaluru", "teamup"],
        is_anonymous: false,
      },
    ])
  }

  // Seed Learning Resources if empty
  const { count: resCount } = await supabase
    .from("learning_resources")
    .select("*", { count: "exact", head: true })

  if ((resCount ?? 0) === 0) {
    await supabase.from("learning_resources").insert([
      {
        author_id: userIds["aarav-gowda"],
        title: "PESCE 4-Year DSA & Product Placement Roadmap",
        description:
          "A realistic semester-by-semester roadmap from 1st year C/C++ basics to 4th year system design & mock interviews.",
        resource_type: "roadmap",
        category: "Placements & DSA",
        tags: ["dsa", "placements", "roadmap", "cpp"],
        content_markdown:
          "# PESCE 4-Year Roadmap\n\n## Year 1: Foundations\n- Master C/C++ or Python syntax, Git, and build 2 small projects.\n\n## Year 2: Core DSA & Development\n- Arrays, Trees, Graphs, DP + one full-stack framework.\n\n## Year 3: Internships & System Design\n- OS, DBMS, CN fundamentals + 2 deployed projects.\n\n## Year 4: Mock Interviews\n- Company-specific revision & peer mocks on Orbitin.",
        difficulty: "beginner",
        department_relevance: ["CSE", "ISE", "AIML", "DS", "MCA"],
      },
      {
        author_id: userIds["karthik-nair"],
        title: "ECE & VLSI Mini-Project Ideas with ESP32 & Verilog",
        description:
          "Curated list of 8 practical hardware + FPGA project ideas suitable for 2nd & 3rd year PESCE mini-projects.",
        resource_type: "project_idea",
        category: "Hardware & VLSI",
        tags: ["esp32", "verilog", "vlsi", "iot"],
        difficulty: "beginner",
        department_relevance: ["ECE", "EEE", "VLSI", "RAI"],
      },
    ])
  }

  console.log("Demo seed complete!")
  console.log("Demo logins (password: " + DEMO_PASSWORD + "):")
  for (const u of DEMO_USERS) {
    console.log(`  - ${u.email} (${u.department}, Year ${u.academic_year})`)
  }
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
