"use client"

import * as React from "react"
import Link from "next/link"
import {
  CheckIcon,
  ExternalLinkIcon,
  FolderGit2Icon,
  PlusIcon,
  SearchIcon,
  ShieldIcon,
  Trash2Icon,
} from "lucide-react"
import { toast } from "sonner"

import {
  addAchievementOrExpAction,
  addProjectAction,
  deleteProjectAction,
  removeAchievementOrExpAction,
  unblockUserAction,
  updateProfileInfoAction,
  updateSkillsAndInterestsAction,
  updateVisibilityAction,
} from "@/actions/profile"
import { AvatarUpload } from "@/components/profiles/avatar-upload"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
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
import { Separator } from "@/components/ui/separator"
import { Spinner } from "@/components/ui/spinner"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import {
  ACADEMIC_YEARS,
  DEGREE_PROGRAMS,
  PESCE_DEPARTMENTS,
  SEMESTERS,
} from "@/lib/constants/pesce"
import { getInitials } from "@/lib/utils"
import type { Database, DegreeProgram, ProfileVisibility } from "@/types/database"

type ProfileRow = Database["public"]["Tables"]["profiles"]["Row"]
type ProjectRow = Database["public"]["Tables"]["profile_projects"]["Row"]
type SkillCatalog = { id: string; slug: string; name: string; category: string }
type InterestCatalog = { id: string; slug: string; name: string }
type BlockedUser = { id: string; username: string; full_name: string; avatar_url: string | null }
type AchievementItem = { id?: string; title: string; subtitle?: string; year?: string }

const degreeItems = DEGREE_PROGRAMS.map((d) => ({ value: d.value, label: d.label }))
const deptItems = PESCE_DEPARTMENTS.map((d) => ({ value: d.code, label: `${d.code} — ${d.name}` }))
const yearItems = ACADEMIC_YEARS.map((y) => ({ value: String(y.value), label: y.label }))
const semItems = SEMESTERS.map((s) => ({ value: String(s), label: `Semester ${s}` }))

export function ProfileEditor({
  profile,
  skillsCatalog,
  interestsCatalog,
  initialSkills,
  initialInterestIds,
  projects,
  blockedUsers,
}: {
  profile: ProfileRow
  skillsCatalog: SkillCatalog[]
  interestsCatalog: InterestCatalog[]
  initialSkills: { has: string[]; teach: string[]; learn: string[] }
  initialInterestIds: string[]
  projects: ProjectRow[]
  blockedUsers: BlockedUser[]
}) {
  // Basic info state
  const [fullName, setFullName] = React.useState(profile.full_name)
  const [username, setUsername] = React.useState(profile.username)
  const [headline, setHeadline] = React.useState(profile.headline ?? "")
  const [bio, setBio] = React.useState(profile.bio ?? "")
  const [degreeProgram, setDegreeProgram] = React.useState<DegreeProgram>(profile.degree_program)
  const [department, setDepartment] = React.useState(profile.department)
  const [academicYear, setAcademicYear] = React.useState(String(profile.academic_year))
  const [semester, setSemester] = React.useState(String(profile.semester))
  const [isMentor, setIsMentor] = React.useState(profile.is_mentor)
  const [mentorCapacity, setMentorCapacity] = React.useState(String(profile.mentor_capacity))
  const [mentorHeadline, setMentorHeadline] = React.useState(profile.mentor_headline ?? "")
  const [availabilityNote, setAvailabilityNote] = React.useState(profile.availability_note ?? "")
  const [githubUrl, setGithubUrl] = React.useState(profile.github_url ?? "")
  const [linkedinUrl, setLinkedinUrl] = React.useState(profile.linkedin_url ?? "")
  const [portfolioUrl, setPortfolioUrl] = React.useState(profile.portfolio_url ?? "")
  const [savingInfo, setSavingInfo] = React.useState(false)

  // Skills & interests state
  const [skillSearch, setSkillSearch] = React.useState("")
  const [bucket, setBucket] = React.useState<"teach" | "has" | "learn">("teach")
  const [hasIds, setHasIds] = React.useState<string[]>(initialSkills.has)
  const [teachIds, setTeachIds] = React.useState<string[]>(initialSkills.teach)
  const [learnIds, setLearnIds] = React.useState<string[]>(initialSkills.learn)
  const [interestIds, setInterestIds] = React.useState<string[]>(initialInterestIds)
  const [savingSkills, setSavingSkills] = React.useState(false)

  // Project dialog state
  const [projOpen, setProjOpen] = React.useState(false)
  const [projTitle, setProjTitle] = React.useState("")
  const [projDesc, setProjDesc] = React.useState("")
  const [projStack, setProjStack] = React.useState("")
  const [projRepo, setProjRepo] = React.useState("")
  const [projDemo, setProjDemo] = React.useState("")
  const [savingProj, setSavingProj] = React.useState(false)

  // Achievement / Experience dialog state
  const [entryOpen, setEntryOpen] = React.useState(false)
  const [entryKind, setEntryKind] = React.useState<"achievement" | "experience">("achievement")
  const [entryTitle, setEntryTitle] = React.useState("")
  const [entrySub, setEntrySub] = React.useState("")
  const [entryYear, setEntryYear] = React.useState("")
  const [savingEntry, setSavingEntry] = React.useState(false)

  // Visibility state
  const [visibility, setVisibility] = React.useState<ProfileVisibility>(profile.visibility)
  const [savingVis, setSavingVis] = React.useState(false)

  const achievements = Array.isArray(profile.achievements)
    ? (profile.achievements as AchievementItem[])
    : []
  const experiences = Array.isArray(profile.experience)
    ? (profile.experience as AchievementItem[])
    : []

  const filteredSkills = React.useMemo(() => {
    const q = skillSearch.trim().toLowerCase()
    if (!q) return skillsCatalog
    return skillsCatalog.filter(
      (s) => s.name.toLowerCase().includes(q) || s.category.toLowerCase().includes(q)
    )
  }, [skillsCatalog, skillSearch])

  async function handleSaveInfo(e: React.FormEvent) {
    e.preventDefault()
    setSavingInfo(true)
    const res = await updateProfileInfoAction({
      full_name: fullName,
      username,
      headline,
      bio,
      degree_program: degreeProgram,
      department,
      academic_year: Number(academicYear),
      semester: Number(semester),
      is_mentor: isMentor,
      mentor_capacity: Number(mentorCapacity),
      mentor_headline: mentorHeadline,
      availability_note: availabilityNote,
      github_url: githubUrl,
      linkedin_url: linkedinUrl,
      portfolio_url: portfolioUrl,
    })
    setSavingInfo(false)
    if (res.error) {
      toast.error(res.error)
      return
    }
    toast.success("Profile updated!")
  }

  function toggleSkill(skillId: string) {
    const updater = (prev: string[]) =>
      prev.includes(skillId) ? prev.filter((id) => id !== skillId) : [...prev, skillId]
    if (bucket === "teach") setTeachIds(updater)
    if (bucket === "has") setHasIds(updater)
    if (bucket === "learn") setLearnIds(updater)
  }

  async function handleSaveSkills() {
    setSavingSkills(true)
    const res = await updateSkillsAndInterestsAction({
      hasSkillIds: hasIds,
      teachSkillIds: teachIds,
      learnSkillIds: learnIds,
      interestIds,
    })
    setSavingSkills(false)
    if (res.error) {
      toast.error(res.error)
      return
    }
    toast.success("Skills & interests saved! Recommendations updated.")
  }

  async function handleAddProject(e: React.FormEvent) {
    e.preventDefault()
    setSavingProj(true)
    const res = await addProjectAction({
      title: projTitle,
      description: projDesc,
      tech_stack: projStack
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      repo_url: projRepo,
      demo_url: projDemo,
    })
    setSavingProj(false)
    if (res.error) {
      toast.error(res.error)
      return
    }
    toast.success("Project added!")
    setProjOpen(false)
    setProjTitle("")
    setProjDesc("")
    setProjStack("")
    setProjRepo("")
    setProjDemo("")
  }

  async function handleAddEntry(e: React.FormEvent) {
    e.preventDefault()
    setSavingEntry(true)
    const res = await addAchievementOrExpAction({
      kind: entryKind,
      title: entryTitle,
      subtitle: entrySub,
      year: entryYear,
    })
    setSavingEntry(false)
    if (res.error) {
      toast.error(res.error)
      return
    }
    toast.success(entryKind === "achievement" ? "Achievement added!" : "Experience added!")
    setEntryOpen(false)
    setEntryTitle("")
    setEntrySub("")
    setEntryYear("")
  }

  async function handleVisibilityChange(nextValues: string[]) {
    const next = nextValues[0] as ProfileVisibility | undefined
    if (!next || next === visibility) return
    setVisibility(next)
    setSavingVis(true)
    const res = await updateVisibilityAction(next)
    setSavingVis(false)
    if (res.error) {
      toast.error(res.error)
      return
    }
    toast.success("Profile visibility updated.")
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">My Profile</h1>
          <p className="text-sm text-muted-foreground">
            Manage how PESCE peers, mentors, and teams discover and connect with you.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          render={<Link href={`/u/${profile.username}`} />}
          nativeButton={false}
        >
          View Public Profile
          <ExternalLinkIcon data-icon="inline-end" />
        </Button>
      </div>

      <Tabs defaultValue="basic">
        <TabsList>
          <TabsTrigger value="basic">Basic &amp; Mentor</TabsTrigger>
          <TabsTrigger value="skills">Skills &amp; Interests</TabsTrigger>
          <TabsTrigger value="portfolio">Projects &amp; Experience</TabsTrigger>
          <TabsTrigger value="safety">Visibility &amp; Safety</TabsTrigger>
        </TabsList>

        <TabsContent value="basic" className="pt-4">
          <Card>
            <CardHeader>
              <CardTitle>Profile Details</CardTitle>
              <CardDescription>
                Self-declared academic info, mentorship availability, and links.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-6">
              <AvatarUpload
                userId={profile.id}
                fullName={profile.full_name}
                avatarUrl={profile.avatar_url}
              />

              <Separator />

              <form onSubmit={handleSaveInfo} className="flex flex-col gap-6">
                <FieldGroup>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field>
                      <FieldLabel htmlFor="p-name">Full Name</FieldLabel>
                      <Input
                        id="p-name"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                      />
                    </Field>
                    <Field>
                      <FieldLabel htmlFor="p-username">Username</FieldLabel>
                      <Input
                        id="p-username"
                        value={username}
                        onChange={(e) =>
                          setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"))
                        }
                      />
                    </Field>
                  </div>

                  <Field>
                    <FieldLabel htmlFor="p-headline">Headline</FieldLabel>
                    <Input
                      id="p-headline"
                      value={headline}
                      onChange={(e) => setHeadline(e.target.value)}
                      placeholder="e.g. 3rd Year CSE · Full-Stack & CP"
                    />
                  </Field>

                  <Field>
                    <FieldLabel htmlFor="p-bio">Short Bio</FieldLabel>
                    <Textarea
                      id="p-bio"
                      rows={3}
                      value={bio}
                      onChange={(e) => setBio(e.target.value)}
                      placeholder="Tell fellow PESCE students what you build, learn, or want to collaborate on..."
                    />
                  </Field>

                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <Field>
                      <FieldLabel>Degree</FieldLabel>
                      <Select
                        items={degreeItems}
                        value={degreeProgram}
                        onValueChange={(v) => v && setDegreeProgram(v as DegreeProgram)}
                      >
                        <SelectTrigger className="w-full">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectGroup>
                            {degreeItems.map((i) => (
                              <SelectItem key={i.value} value={i.value}>
                                {i.label}
                              </SelectItem>
                            ))}
                          </SelectGroup>
                        </SelectContent>
                      </Select>
                    </Field>
                    <Field>
                      <FieldLabel>Department</FieldLabel>
                      <Select
                        items={deptItems}
                        value={department}
                        onValueChange={(v) => v && setDepartment(v)}
                      >
                        <SelectTrigger className="w-full">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectGroup>
                            {deptItems.map((i) => (
                              <SelectItem key={i.value} value={i.value}>
                                {i.label}
                              </SelectItem>
                            ))}
                          </SelectGroup>
                        </SelectContent>
                      </Select>
                    </Field>
                    <Field>
                      <FieldLabel>Academic Year</FieldLabel>
                      <Select
                        items={yearItems}
                        value={academicYear}
                        onValueChange={(v) => v && setAcademicYear(v)}
                      >
                        <SelectTrigger className="w-full">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectGroup>
                            {yearItems.map((i) => (
                              <SelectItem key={i.value} value={i.value}>
                                {i.label}
                              </SelectItem>
                            ))}
                          </SelectGroup>
                        </SelectContent>
                      </Select>
                    </Field>
                    <Field>
                      <FieldLabel>Semester</FieldLabel>
                      <Select
                        items={semItems}
                        value={semester}
                        onValueChange={(v) => v && setSemester(v)}
                      >
                        <SelectTrigger className="w-full">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectGroup>
                            {semItems.map((i) => (
                              <SelectItem key={i.value} value={i.value}>
                                {i.label}
                              </SelectItem>
                            ))}
                          </SelectGroup>
                        </SelectContent>
                      </Select>
                    </Field>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-3">
                    <Field>
                      <FieldLabel htmlFor="p-github">GitHub URL</FieldLabel>
                      <Input
                        id="p-github"
                        value={githubUrl}
                        onChange={(e) => setGithubUrl(e.target.value)}
                        placeholder="https://github.com/..."
                      />
                    </Field>
                    <Field>
                      <FieldLabel htmlFor="p-linkedin">LinkedIn URL</FieldLabel>
                      <Input
                        id="p-linkedin"
                        value={linkedinUrl}
                        onChange={(e) => setLinkedinUrl(e.target.value)}
                        placeholder="https://linkedin.com/in/..."
                      />
                    </Field>
                    <Field>
                      <FieldLabel htmlFor="p-portfolio">Portfolio URL</FieldLabel>
                      <Input
                        id="p-portfolio"
                        value={portfolioUrl}
                        onChange={(e) => setPortfolioUrl(e.target.value)}
                        placeholder="https://..."
                      />
                    </Field>
                  </div>

                  <Field orientation="horizontal" className="justify-between rounded-lg border p-3">
                    <div className="flex flex-col gap-0.5">
                      <FieldLabel htmlFor="p-mentor">Available to Mentor Others</FieldLabel>
                      <FieldDescription>
                        Appear in Mentorship discovery regardless of your academic year.
                      </FieldDescription>
                    </div>
                    <Switch id="p-mentor" checked={isMentor} onCheckedChange={setIsMentor} />
                  </Field>

                  {isMentor && (
                    <div className="flex flex-col gap-4 rounded-lg border bg-muted/30 p-4">
                      <Field>
                        <FieldLabel htmlFor="p-mhead">What I can help others with</FieldLabel>
                        <Input
                          id="p-mhead"
                          value={mentorHeadline}
                          onChange={(e) => setMentorHeadline(e.target.value)}
                          placeholder="e.g. React projects, DSA prep, hackathon pitching"
                        />
                      </Field>
                      <div className="grid gap-4 sm:grid-cols-2">
                        <Field>
                          <FieldLabel htmlFor="p-mcap">Max Active Mentees</FieldLabel>
                          <Input
                            id="p-mcap"
                            type="number"
                            min={1}
                            max={10}
                            value={mentorCapacity}
                            onChange={(e) => setMentorCapacity(e.target.value)}
                          />
                        </Field>
                        <Field>
                          <FieldLabel htmlFor="p-mavail">Availability</FieldLabel>
                          <Input
                            id="p-mavail"
                            value={availabilityNote}
                            onChange={(e) => setAvailabilityNote(e.target.value)}
                            placeholder="e.g. Evenings & Weekends"
                          />
                        </Field>
                      </div>
                    </div>
                  )}
                </FieldGroup>

                <div>
                  <Button type="submit" disabled={savingInfo}>
                    {savingInfo && <Spinner data-icon="inline-start" />}
                    Save Profile Details
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="skills" className="pt-4">
          <Card>
            <CardHeader>
              <CardTitle>Skills &amp; Interests</CardTitle>
              <CardDescription>
                Powers rule-based mentor, teammate, and discussion recommendations.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-5">
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant={bucket === "teach" ? "default" : "outline"}
                  onClick={() => setBucket("teach")}
                >
                  Can Help Others With ({teachIds.length})
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={bucket === "has" ? "default" : "outline"}
                  onClick={() => setBucket("has")}
                >
                  Skills / Expertise ({hasIds.length})
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={bucket === "learn" ? "default" : "outline"}
                  onClick={() => setBucket("learn")}
                >
                  Want to Learn ({learnIds.length})
                </Button>
              </div>

              <InputGroup>
                <InputGroupAddon>
                  <SearchIcon />
                </InputGroupAddon>
                <InputGroupInput
                  placeholder="Search skills..."
                  value={skillSearch}
                  onChange={(e) => setSkillSearch(e.target.value)}
                />
              </InputGroup>

              <div className="flex max-h-60 flex-wrap gap-2 overflow-y-auto rounded-lg border p-3">
                {filteredSkills.map((skill) => {
                  const activeList =
                    bucket === "teach" ? teachIds : bucket === "has" ? hasIds : learnIds
                  const active = activeList.includes(skill.id)
                  return (
                    <Button
                      key={skill.id}
                      type="button"
                      size="xs"
                      variant={active ? "default" : "outline"}
                      onClick={() => toggleSkill(skill.id)}
                    >
                      {active && <CheckIcon data-icon="inline-start" />}
                      {skill.name}
                    </Button>
                  )
                })}
              </div>

              <Separator />

              <FieldSet>
                <FieldLegend variant="label">Interests &amp; Areas to Explore</FieldLegend>
                <div className="flex flex-wrap gap-2">
                  {interestsCatalog.map((interest) => {
                    const active = interestIds.includes(interest.id)
                    return (
                      <Button
                        key={interest.id}
                        type="button"
                        size="xs"
                        variant={active ? "default" : "outline"}
                        onClick={() =>
                          setInterestIds((prev) =>
                            prev.includes(interest.id)
                              ? prev.filter((id) => id !== interest.id)
                              : [...prev, interest.id]
                          )
                        }
                      >
                        {active && <CheckIcon data-icon="inline-start" />}
                        {interest.name}
                      </Button>
                    )
                  })}
                </div>
              </FieldSet>
            </CardContent>
            <CardFooter>
              <Button type="button" disabled={savingSkills} onClick={handleSaveSkills}>
                {savingSkills && <Spinner data-icon="inline-start" />}
                Save Skills &amp; Interests
              </Button>
            </CardFooter>
          </Card>
        </TabsContent>

        <TabsContent value="portfolio" className="flex flex-col gap-6 pt-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2">
              <div>
                <CardTitle>Projects</CardTitle>
                <CardDescription>Showcase hackathons, course builds, and open source.</CardDescription>
              </div>
              <Dialog open={projOpen} onOpenChange={setProjOpen}>
                <DialogTrigger render={<Button size="sm" />}>
                  <PlusIcon data-icon="inline-start" />
                  Add Project
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Add Portfolio Project</DialogTitle>
                    <DialogDescription>
                      Highlight a project for mentors and potential teammates.
                    </DialogDescription>
                  </DialogHeader>
                  <form onSubmit={handleAddProject} className="flex flex-col gap-4">
                    <FieldGroup>
                      <Field>
                        <FieldLabel htmlFor="proj-title">Title</FieldLabel>
                        <Input
                          id="proj-title"
                          value={projTitle}
                          onChange={(e) => setProjTitle(e.target.value)}
                          required
                        />
                      </Field>
                      <Field>
                        <FieldLabel htmlFor="proj-desc">Description</FieldLabel>
                        <Textarea
                          id="proj-desc"
                          rows={3}
                          value={projDesc}
                          onChange={(e) => setProjDesc(e.target.value)}
                          required
                        />
                      </Field>
                      <Field>
                        <FieldLabel htmlFor="proj-stack">Tech Stack (comma separated)</FieldLabel>
                        <Input
                          id="proj-stack"
                          value={projStack}
                          onChange={(e) => setProjStack(e.target.value)}
                          placeholder="Next.js, TypeScript, Supabase"
                        />
                      </Field>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <Field>
                          <FieldLabel htmlFor="proj-repo">Repo URL</FieldLabel>
                          <Input
                            id="proj-repo"
                            value={projRepo}
                            onChange={(e) => setProjRepo(e.target.value)}
                          />
                        </Field>
                        <Field>
                          <FieldLabel htmlFor="proj-demo">Live Demo URL</FieldLabel>
                          <Input
                            id="proj-demo"
                            value={projDemo}
                            onChange={(e) => setProjDemo(e.target.value)}
                          />
                        </Field>
                      </div>
                    </FieldGroup>
                    <DialogFooter>
                      <Button type="button" variant="outline" onClick={() => setProjOpen(false)}>
                        Cancel
                      </Button>
                      <Button type="submit" disabled={savingProj}>
                        {savingProj && <Spinner data-icon="inline-start" />}
                        Save Project
                      </Button>
                    </DialogFooter>
                  </form>
                </DialogContent>
              </Dialog>
            </CardHeader>
            <CardContent>
              {projects.length === 0 ? (
                <Empty>
                  <EmptyHeader>
                    <EmptyMedia variant="icon">
                      <FolderGit2Icon />
                    </EmptyMedia>
                    <EmptyTitle>No projects added yet</EmptyTitle>
                    <EmptyDescription>
                      Add class mini-projects, hackathon demos, or GitHub repos.
                    </EmptyDescription>
                  </EmptyHeader>
                </Empty>
              ) : (
                <div className="grid gap-3 md:grid-cols-2">
                  {projects.map((proj) => (
                    <Card key={proj.id}>
                      <CardHeader className="flex flex-row items-start justify-between gap-2">
                        <div>
                          <CardTitle className="text-base">{proj.title}</CardTitle>
                          <CardDescription>{proj.description}</CardDescription>
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-xs"
                          aria-label="Delete project"
                          onClick={async () => {
                            const res = await deleteProjectAction(proj.id)
                            if (res.error) toast.error(res.error)
                            else toast.success("Project removed.")
                          }}
                        >
                          <Trash2Icon />
                        </Button>
                      </CardHeader>
                      <CardContent className="flex flex-wrap gap-1.5">
                        {proj.tech_stack.map((tech) => (
                          <Badge key={tech} variant="secondary">
                            {tech}
                          </Badge>
                        ))}
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2">
              <div>
                <CardTitle>Achievements &amp; Experience</CardTitle>
                <CardDescription>Hackathon wins, club roles, internships, and labs.</CardDescription>
              </div>
              <Dialog open={entryOpen} onOpenChange={setEntryOpen}>
                <DialogTrigger render={<Button size="sm" variant="outline" />}>
                  <PlusIcon data-icon="inline-start" />
                  Add Entry
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Add Achievement or Experience</DialogTitle>
                    <DialogDescription>
                      Visible on your public PESCE student profile.
                    </DialogDescription>
                  </DialogHeader>
                  <form onSubmit={handleAddEntry} className="flex flex-col gap-4">
                    <FieldGroup>
                      <Field>
                        <FieldLabel>Type</FieldLabel>
                        <ToggleGroup
                          value={[entryKind]}
                          onValueChange={(v) => {
                            const val = v[0] as "achievement" | "experience" | undefined
                            if (val) setEntryKind(val)
                          }}
                          spacing={2}
                        >
                          <ToggleGroupItem value="achievement">Achievement</ToggleGroupItem>
                          <ToggleGroupItem value="experience">Experience</ToggleGroupItem>
                        </ToggleGroup>
                      </Field>
                      <Field>
                        <FieldLabel htmlFor="entry-title">Title</FieldLabel>
                        <Input
                          id="entry-title"
                          value={entryTitle}
                          onChange={(e) => setEntryTitle(e.target.value)}
                          placeholder="e.g. SIH Finalist / IEEE Club Lead"
                          required
                        />
                      </Field>
                      <Field>
                        <FieldLabel htmlFor="entry-sub">Organization / Details</FieldLabel>
                        <Input
                          id="entry-sub"
                          value={entrySub}
                          onChange={(e) => setEntrySub(e.target.value)}
                        />
                      </Field>
                      <Field>
                        <FieldLabel htmlFor="entry-year">Year / Duration</FieldLabel>
                        <Input
                          id="entry-year"
                          value={entryYear}
                          onChange={(e) => setEntryYear(e.target.value)}
                          placeholder="e.g. 2026"
                        />
                      </Field>
                    </FieldGroup>
                    <DialogFooter>
                      <Button type="button" variant="outline" onClick={() => setEntryOpen(false)}>
                        Cancel
                      </Button>
                      <Button type="submit" disabled={savingEntry}>
                        {savingEntry && <Spinner data-icon="inline-start" />}
                        Save
                      </Button>
                    </DialogFooter>
                  </form>
                </DialogContent>
              </Dialog>
            </CardHeader>
            <CardContent className="grid gap-4 md:grid-cols-2">
              <div className="flex flex-col gap-2">
                <h3 className="text-sm font-medium">Achievements</h3>
                {achievements.length === 0 ? (
                  <p className="text-xs text-muted-foreground">No achievements added yet.</p>
                ) : (
                  achievements.map((item, idx) => (
                    <div
                      key={item.id ?? `${item.title}-${idx}`}
                      className="flex items-center justify-between gap-2 rounded-lg border p-2.5"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">{item.title}</p>
                        {(item.subtitle || item.year) && (
                          <p className="truncate text-xs text-muted-foreground">
                            {[item.subtitle, item.year].filter(Boolean).join(" · ")}
                          </p>
                        )}
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        aria-label="Remove achievement"
                        onClick={() => removeAchievementOrExpAction("achievement", idx)}
                      >
                        <Trash2Icon />
                      </Button>
                    </div>
                  ))
                )}
              </div>

              <div className="flex flex-col gap-2">
                <h3 className="text-sm font-medium">Experience</h3>
                {experiences.length === 0 ? (
                  <p className="text-xs text-muted-foreground">No experience added yet.</p>
                ) : (
                  experiences.map((item, idx) => (
                    <div
                      key={item.id ?? `${item.title}-${idx}`}
                      className="flex items-center justify-between gap-2 rounded-lg border p-2.5"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">{item.title}</p>
                        {(item.subtitle || item.year) && (
                          <p className="truncate text-xs text-muted-foreground">
                            {[item.subtitle, item.year].filter(Boolean).join(" · ")}
                          </p>
                        )}
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        aria-label="Remove experience"
                        onClick={() => removeAchievementOrExpAction("experience", idx)}
                      >
                        <Trash2Icon />
                      </Button>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="safety" className="flex flex-col gap-6 pt-4">
          <Card>
            <CardHeader>
              <CardTitle>Profile Visibility</CardTitle>
              <CardDescription>
                Control who can discover your profile in search and recommendations.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <ToggleGroup
                value={[visibility]}
                onValueChange={handleVisibilityChange}
                spacing={2}
                disabled={savingVis}
              >
                <ToggleGroupItem value="campus">All PESCE Students</ToggleGroupItem>
                <ToggleGroupItem value="connections">Connections Only</ToggleGroupItem>
                <ToggleGroupItem value="hidden">Hidden from Discovery</ToggleGroupItem>
              </ToggleGroup>
              <p className="text-xs text-muted-foreground">
                Hidden profiles never appear in Discover or Mentor recommendations, while keeping
                access to Community, Resources, and existing chats.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Blocked Users</CardTitle>
              <CardDescription>
                Blocked students cannot message you or send mentorship/team requests.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {blockedUsers.length === 0 ? (
                <Empty>
                  <EmptyHeader>
                    <EmptyMedia variant="icon">
                      <ShieldIcon />
                    </EmptyMedia>
                    <EmptyTitle>No blocked users</EmptyTitle>
                    <EmptyDescription>You have not blocked anyone on Orbitin.</EmptyDescription>
                  </EmptyHeader>
                </Empty>
              ) : (
                <div className="flex flex-col gap-2">
                  {blockedUsers.map((bu) => (
                    <div
                      key={bu.id}
                      className="flex items-center justify-between gap-3 rounded-lg border p-3"
                    >
                      <div className="flex items-center gap-3">
                        <Avatar className="size-9">
                          <AvatarImage src={bu.avatar_url ?? undefined} alt={bu.full_name} />
                          <AvatarFallback>{getInitials(bu.full_name)}</AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="text-sm font-medium">{bu.full_name}</p>
                          <p className="text-xs text-muted-foreground">@{bu.username}</p>
                        </div>
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={async () => {
                          const res = await unblockUserAction(bu.id)
                          if (res.error) toast.error(res.error)
                          else toast.success(`Unblocked ${bu.full_name}`)
                        }}
                      >
                        Unblock
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
