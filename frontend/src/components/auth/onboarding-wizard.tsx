"use client"

import * as React from "react"
import { ArrowLeftIcon, ArrowRightIcon, CheckIcon, SearchIcon, SparklesIcon } from "lucide-react"
import { toast } from "sonner"

import { completeOnboardingAction } from "@/actions/onboarding"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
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
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldSet,
  FieldLegend,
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
import { Spinner } from "@/components/ui/spinner"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import {
  ACADEMIC_YEARS,
  COLLEGE_NAME,
  DEGREE_PROGRAMS,
  PESCE_DEPARTMENTS,
  SEMESTERS,
} from "@/lib/constants/pesce"
import type { DegreeProgram } from "@/types/database"

type SkillOption = { id: string; slug: string; name: string; category: string }
type InterestOption = { id: string; slug: string; name: string }

type OnboardingWizardProps = {
  initialProfile: {
    full_name: string
    username: string
    github_url: string | null
  }
  skills: SkillOption[]
  interests: InterestOption[]
}

const degreeItems = DEGREE_PROGRAMS.map((d) => ({ value: d.value, label: d.label }))
const deptItems = PESCE_DEPARTMENTS.map((d) => ({ value: d.code, label: `${d.code} — ${d.name}` }))
const yearItems = ACADEMIC_YEARS.map((y) => ({ value: String(y.value), label: y.label }))
const semesterItems = SEMESTERS.map((s) => ({ value: String(s), label: `Semester ${s}` }))

export function OnboardingWizard({
  initialProfile,
  skills,
  interests,
}: OnboardingWizardProps) {
  const [step, setStep] = React.useState<1 | 2 | 3>(1)
  const [pending, setPending] = React.useState(false)

  // Step 1: Academic & Identity
  const [fullName, setFullName] = React.useState(initialProfile.full_name)
  const [username, setUsername] = React.useState(initialProfile.username)
  const [headline, setHeadline] = React.useState("")
  const [degreeProgram, setDegreeProgram] = React.useState<DegreeProgram>("BE")
  const [department, setDepartment] = React.useState("CSE")
  const [academicYear, setAcademicYear] = React.useState("1")
  const [semester, setSemester] = React.useState("1")

  // Step 2: Skills (Has / Teach / Learn)
  const [skillQuery, setSkillQuery] = React.useState("")
  const [activeBucket, setActiveBucket] = React.useState<"has" | "teach" | "learn">("learn")
  const [hasSkillIds, setHasSkillIds] = React.useState<string[]>([])
  const [teachSkillIds, setTeachSkillIds] = React.useState<string[]>([])
  const [learnSkillIds, setLearnSkillIds] = React.useState<string[]>([])

  // Step 3: Interests & Mentor Setup
  const [selectedInterestIds, setSelectedInterestIds] = React.useState<string[]>([])
  const [isMentor, setIsMentor] = React.useState(false)
  const [mentorCapacity, setMentorCapacity] = React.useState("3")
  const [mentorHeadline, setMentorHeadline] = React.useState("")
  const [availabilityNote, setAvailabilityNote] = React.useState("")
  const [githubUrl, setGithubUrl] = React.useState(initialProfile.github_url ?? "")
  const [linkedinUrl, setLinkedinUrl] = React.useState("")

  const filteredSkills = React.useMemo(() => {
    const q = skillQuery.trim().toLowerCase()
    if (!q) return skills
    return skills.filter(
      (s) => s.name.toLowerCase().includes(q) || s.category.toLowerCase().includes(q)
    )
  }, [skills, skillQuery])

  function toggleSkill(skillId: string, bucket: "has" | "teach" | "learn") {
    const updater = (prev: string[]) =>
      prev.includes(skillId) ? prev.filter((id) => id !== skillId) : [...prev, skillId]

    if (bucket === "has") setHasSkillIds(updater)
    if (bucket === "teach") setTeachSkillIds(updater)
    if (bucket === "learn") setLearnSkillIds(updater)
  }

  function isSelectedInActiveBucket(skillId: string) {
    if (activeBucket === "has") return hasSkillIds.includes(skillId)
    if (activeBucket === "teach") return teachSkillIds.includes(skillId)
    return learnSkillIds.includes(skillId)
  }

  function toggleInterest(id: string) {
    setSelectedInterestIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    )
  }

  function nextStep() {
    if (step === 1) {
      if (fullName.trim().length < 2 || username.trim().length < 3 || headline.trim().length < 4) {
        toast.error("Please fill in your name, username, and a short headline.")
        return
      }
      setStep(2)
    } else if (step === 2) {
      if (hasSkillIds.length + teachSkillIds.length + learnSkillIds.length === 0) {
        toast.error("Select at least one skill you have, teach, or want to learn.")
        return
      }
      setStep(3)
    }
  }

  async function handleFinish() {
    if (selectedInterestIds.length === 0) {
      toast.error("Pick at least one interest so we can match peers and teams.")
      return
    }

    setPending(true)
    const result = await completeOnboardingAction({
      full_name: fullName.trim(),
      username: username.trim().toLowerCase(),
      headline: headline.trim(),
      degree_program: degreeProgram,
      department,
      academic_year: Number(academicYear),
      semester: Number(semester),
      has_skill_ids: hasSkillIds,
      teach_skill_ids: teachSkillIds,
      learn_skill_ids: learnSkillIds,
      interest_ids: selectedInterestIds,
      is_mentor: isMentor,
      mentor_capacity: Number(mentorCapacity),
      mentor_headline: mentorHeadline.trim(),
      availability_note: availabilityNote.trim(),
      github_url: githubUrl.trim(),
      linkedin_url: linkedinUrl.trim(),
    })

    if (result?.error) {
      toast.error(result.error)
      setPending(false)
    }
  }

  return (
    <Card className="w-full max-w-2xl">
      <CardHeader>
        <div className="flex items-center justify-between gap-2">
          <Badge variant="secondary">Step {step} of 3</Badge>
          <span className="text-xs text-muted-foreground">{COLLEGE_NAME}</span>
        </div>
        <CardTitle>
          {step === 1 && "Tell peers who you are at PESCE"}
          {step === 2 && "What you know & what you want to learn"}
          {step === 3 && "Interests, mentorship & links"}
        </CardTitle>
        <CardDescription>
          {step === 1 && "Self-declared academic info helps match you across departments and years."}
          {step === 2 && "Every student can both guide others and seek guidance in new areas."}
          {step === 3 && "Orbitin uses these tags to explain why mentors, teams, and posts fit you."}
        </CardDescription>
      </CardHeader>

      <CardContent className="flex flex-col gap-6">
        {step === 1 && (
          <FieldGroup>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="ob-name">Full Name</FieldLabel>
                <Input
                  id="ob-name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Sneha Rao"
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="ob-username">Username</FieldLabel>
                <Input
                  id="ob-username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"))}
                  placeholder="sneha-rao"
                />
                <FieldDescription>Used for your /u/{username || "username"} profile URL.</FieldDescription>
              </Field>
            </div>

            <Field>
              <FieldLabel htmlFor="ob-headline">Short Headline</FieldLabel>
              <Input
                id="ob-headline"
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                placeholder="e.g. 2nd Year CSE · Building Web Apps & Learning DSA"
              />
            </Field>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel>Degree Program</FieldLabel>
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
                      {degreeItems.map((item) => (
                        <SelectItem key={item.value} value={item.value}>
                          {item.label}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </Field>

              <Field>
                <FieldLabel>Department / Branch</FieldLabel>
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
                      {deptItems.map((item) => (
                        <SelectItem key={item.value} value={item.value}>
                          {item.label}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </Field>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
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
                      {yearItems.map((item) => (
                        <SelectItem key={item.value} value={item.value}>
                          {item.label}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </Field>

              <Field>
                <FieldLabel>Current Semester</FieldLabel>
                <Select
                  items={semesterItems}
                  value={semester}
                  onValueChange={(v) => v && setSemester(v)}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {semesterItems.map((item) => (
                        <SelectItem key={item.value} value={item.value}>
                          {item.label}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </Field>
            </div>
          </FieldGroup>
        )}

        {step === 2 && (
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                size="sm"
                variant={activeBucket === "learn" ? "default" : "outline"}
                onClick={() => setActiveBucket("learn")}
              >
                Want to Learn ({learnSkillIds.length})
              </Button>
              <Button
                type="button"
                size="sm"
                variant={activeBucket === "teach" ? "default" : "outline"}
                onClick={() => setActiveBucket("teach")}
              >
                Can Help Others With ({teachSkillIds.length})
              </Button>
              <Button
                type="button"
                size="sm"
                variant={activeBucket === "has" ? "default" : "outline"}
                onClick={() => setActiveBucket("has")}
              >
                General Skills ({hasSkillIds.length})
              </Button>
            </div>

            <InputGroup>
              <InputGroupAddon>
                <SearchIcon />
              </InputGroupAddon>
              <InputGroupInput
                placeholder="Filter skills (e.g. Next.js, C++, Verilog, SolidWorks)..."
                value={skillQuery}
                onChange={(e) => setSkillQuery(e.target.value)}
              />
            </InputGroup>

            <div className="flex max-h-64 flex-wrap gap-2 overflow-y-auto rounded-lg border p-3">
              {filteredSkills.map((skill) => {
                const selected = isSelectedInActiveBucket(skill.id)
                return (
                  <Button
                    key={skill.id}
                    type="button"
                    size="xs"
                    variant={selected ? "default" : "outline"}
                    onClick={() => toggleSkill(skill.id, activeBucket)}
                  >
                    {selected && <CheckIcon data-icon="inline-start" />}
                    {skill.name}
                  </Button>
                )
              })}
            </div>

            <Alert>
              <SparklesIcon />
              <AlertTitle>How matching uses these buckets</AlertTitle>
              <AlertDescription>
                Your <strong>Want to Learn</strong> tags match against mentors&apos;{" "}
                <strong>Can Help Others With</strong> tags, while your{" "}
                <strong>General Skills</strong> &amp; <strong>Can Help</strong> tags unlock TeamUp role matches.
              </AlertDescription>
            </Alert>
          </div>
        )}

        {step === 3 && (
          <FieldGroup>
            <FieldSet>
              <FieldLegend variant="label">Interests &amp; Communities</FieldLegend>
              <FieldDescription>Select topics you want to explore at PESCE.</FieldDescription>
              <div className="flex flex-wrap gap-2">
                {interests.map((interest) => {
                  const selected = selectedInterestIds.includes(interest.id)
                  return (
                    <Button
                      key={interest.id}
                      type="button"
                      size="xs"
                      variant={selected ? "default" : "outline"}
                      onClick={() => toggleInterest(interest.id)}
                    >
                      {selected && <CheckIcon data-icon="inline-start" />}
                      {interest.name}
                    </Button>
                  )
                })}
              </div>
            </FieldSet>

            <Field orientation="horizontal" className="justify-between rounded-lg border p-3">
              <div className="flex flex-col gap-0.5">
                <FieldLabel htmlFor="ob-mentor">Available to mentor peers/juniors</FieldLabel>
                <FieldDescription>
                  Any year can mentor—e.g. a 2nd-year skilled in web dev can guide a 1st-year.
                </FieldDescription>
              </div>
              <Switch id="ob-mentor" checked={isMentor} onCheckedChange={setIsMentor} />
            </Field>

            {isMentor && (
              <div className="flex flex-col gap-4 rounded-lg border bg-muted/30 p-4">
                <Field>
                  <FieldLabel htmlFor="ob-mentor-headline">What can you help others with?</FieldLabel>
                  <Textarea
                    id="ob-mentor-headline"
                    rows={2}
                    value={mentorHeadline}
                    onChange={(e) => setMentorHeadline(e.target.value)}
                    placeholder="e.g. Getting started with Git, React projects, or VTU lab prep"
                  />
                </Field>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field>
                    <FieldLabel htmlFor="ob-capacity">Max Active Mentees</FieldLabel>
                    <Input
                      id="ob-capacity"
                      type="number"
                      min={1}
                      max={10}
                      value={mentorCapacity}
                      onChange={(e) => setMentorCapacity(e.target.value)}
                    />
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="ob-avail">Availability Note</FieldLabel>
                    <Input
                      id="ob-avail"
                      value={availabilityNote}
                      onChange={(e) => setAvailabilityNote(e.target.value)}
                      placeholder="e.g. Weekends & evenings after 6 PM"
                    />
                  </Field>
                </div>
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="ob-github">GitHub URL (optional)</FieldLabel>
                <Input
                  id="ob-github"
                  value={githubUrl}
                  onChange={(e) => setGithubUrl(e.target.value)}
                  placeholder="https://github.com/username"
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="ob-linkedin">LinkedIn URL (optional)</FieldLabel>
                <Input
                  id="ob-linkedin"
                  value={linkedinUrl}
                  onChange={(e) => setLinkedinUrl(e.target.value)}
                  placeholder="https://linkedin.com/in/username"
                />
              </Field>
            </div>
          </FieldGroup>
        )}
      </CardContent>

      <CardFooter className="justify-between">
        {step > 1 ? (
          <Button type="button" variant="outline" onClick={() => setStep((s) => (s - 1) as 1 | 2 | 3)}>
            <ArrowLeftIcon data-icon="inline-start" />
            Back
          </Button>
        ) : (
          <div />
        )}

        {step < 3 ? (
          <Button type="button" onClick={nextStep}>
            Continue
            <ArrowRightIcon data-icon="inline-end" />
          </Button>
        ) : (
          <Button type="button" disabled={pending} onClick={handleFinish}>
            {pending && <Spinner data-icon="inline-start" />}
            Launch Orbitin
          </Button>
        )}
      </CardFooter>
    </Card>
  )
}
