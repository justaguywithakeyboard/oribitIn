"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { LockIcon, MailIcon, UserIcon } from "lucide-react"
import { toast } from "sonner"

import { OAuthButtons } from "@/components/auth/oauth-buttons"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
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
} from "@/components/ui/field"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group"
import { Separator } from "@/components/ui/separator"
import { Spinner } from "@/components/ui/spinner"
import { createClient } from "@/lib/supabase/client"
import { loginSchema, signupSchema } from "@/lib/validators/auth"

export function AuthForm({
  mode,
  nextPath = "/dashboard",
}: {
  mode: "login" | "signup"
  nextPath?: string
}) {
  const router = useRouter()
  const [fullName, setFullName] = React.useState("")
  const [email, setEmail] = React.useState("")
  const [password, setPassword] = React.useState("")
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>({})
  const [pending, setPending] = React.useState(false)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setFieldErrors({})

    if (mode === "signup") {
      const parsed = signupSchema.safeParse({ fullName, email, password })
      if (!parsed.success) {
        const errs: Record<string, string> = {}
        for (const issue of parsed.error.issues) {
          const key = String(issue.path[0] ?? "form")
          errs[key] = issue.message
        }
        setFieldErrors(errs)
        return
      }
    } else {
      const parsed = loginSchema.safeParse({ email, password })
      if (!parsed.success) {
        const errs: Record<string, string> = {}
        for (const issue of parsed.error.issues) {
          const key = String(issue.path[0] ?? "form")
          errs[key] = issue.message
        }
        setFieldErrors(errs)
        return
      }
    }

    setPending(true)
    try {
      const supabase = createClient()
      if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: { full_name: fullName.trim() },
            emailRedirectTo: `${window.location.origin}/auth/callback?next=/onboarding`,
          },
        })
        if (error) {
          toast.error(error.message)
          setPending(false)
          return
        }
        if (data.session) {
          toast.success("Account created! Let's set up your PESCE profile.")
          router.refresh()
          router.push("/onboarding")
        } else {
          toast.success("Account created! Check your inbox or sign in if confirmation is off.")
          router.push("/login")
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        })
        if (error) {
          toast.error(error.message)
          setPending(false)
          return
        }
        toast.success("Welcome back to Orbitin!")
        router.refresh()
        router.push(nextPath)
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Authentication failed.")
      setPending(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{mode === "login" ? "Sign in to Orbitin" : "Create your Orbitin account"}</CardTitle>
        <CardDescription>
          {mode === "login"
            ? "Connect with PESCE mentors, teammates, and campus discussions."
            : "Any personal email, Google, or GitHub account works—no college email required."}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        <OAuthButtons nextPath={nextPath} />

        <div className="flex items-center gap-3">
          <Separator className="flex-1" />
          <span className="text-xs text-muted-foreground">OR CONTINUE WITH EMAIL</span>
          <Separator className="flex-1" />
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <FieldGroup>
            {mode === "signup" && (
              <Field data-invalid={Boolean(fieldErrors.fullName) || undefined}>
                <FieldLabel htmlFor="fullName">Full Name</FieldLabel>
                <InputGroup>
                  <InputGroupAddon>
                    <UserIcon />
                  </InputGroupAddon>
                  <InputGroupInput
                    id="fullName"
                    placeholder="e.g. Sneha Rao"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    aria-invalid={Boolean(fieldErrors.fullName) || undefined}
                  />
                </InputGroup>
                {fieldErrors.fullName && (
                  <FieldDescription>{fieldErrors.fullName}</FieldDescription>
                )}
              </Field>
            )}

            <Field data-invalid={Boolean(fieldErrors.email) || undefined}>
              <FieldLabel htmlFor="email">Email</FieldLabel>
              <InputGroup>
                <InputGroupAddon>
                  <MailIcon />
                </InputGroupAddon>
                <InputGroupInput
                  id="email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  aria-invalid={Boolean(fieldErrors.email) || undefined}
                />
              </InputGroup>
              {fieldErrors.email && (
                <FieldDescription>{fieldErrors.email}</FieldDescription>
              )}
            </Field>

            <Field data-invalid={Boolean(fieldErrors.password) || undefined}>
              <FieldLabel htmlFor="password">Password</FieldLabel>
              <InputGroup>
                <InputGroupAddon>
                  <LockIcon />
                </InputGroupAddon>
                <InputGroupInput
                  id="password"
                  type="password"
                  autoComplete={mode === "login" ? "current-password" : "new-password"}
                  placeholder={mode === "signup" ? "At least 8 characters" : "Your password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  aria-invalid={Boolean(fieldErrors.password) || undefined}
                />
              </InputGroup>
              {fieldErrors.password && (
                <FieldDescription>{fieldErrors.password}</FieldDescription>
              )}
            </Field>
          </FieldGroup>

          <Button type="submit" disabled={pending} className="w-full">
            {pending && <Spinner data-icon="inline-start" />}
            {mode === "login" ? "Sign In" : "Create Account"}
          </Button>
        </form>

        {mode === "login" && (
          <Alert>
            <AlertTitle>Demo Student Credentials</AlertTitle>
            <AlertDescription className="flex flex-col gap-1.5">
              <span>
                After running seed data, sign in as{" "}
                <code className="font-mono text-xs">sneha.aiml@orbitin.demo</code> (1st Yr) or{" "}
                <code className="font-mono text-xs">aarav.cse@orbitin.demo</code> (4th Yr Mentor).
              </span>
              <div className="flex flex-wrap gap-2 pt-1">
                <Button
                  type="button"
                  size="xs"
                  variant="secondary"
                  onClick={() => {
                    setEmail("sneha.aiml@orbitin.demo")
                    setPassword("OrbitinDemo@2026")
                  }}
                >
                  Fill 1st-Yr Mentee
                </Button>
                <Button
                  type="button"
                  size="xs"
                  variant="secondary"
                  onClick={() => {
                    setEmail("aarav.cse@orbitin.demo")
                    setPassword("OrbitinDemo@2026")
                  }}
                >
                  Fill 4th-Yr Mentor
                </Button>
              </div>
            </AlertDescription>
          </Alert>
        )}
      </CardContent>
      <CardFooter className="justify-center text-sm text-muted-foreground">
        {mode === "login" ? (
          <span>
            New to Orbitin?{" "}
            <Link href="/signup" className="font-medium text-foreground underline underline-offset-4">
              Create an account
            </Link>
          </span>
        ) : (
          <span>
            Already have an account?{" "}
            <Link href="/login" className="font-medium text-foreground underline underline-offset-4">
              Sign in
            </Link>
          </span>
        )}
      </CardFooter>
    </Card>
  )
}
