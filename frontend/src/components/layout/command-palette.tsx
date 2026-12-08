"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import {
  BellIcon,
  BookOpenIcon,
  CompassIcon,
  GraduationCapIcon,
  LayoutDashboardIcon,
  MessageSquareIcon,
  MessagesSquareIcon,
  PlusIcon,
  SearchIcon,
  UserIcon,
  UsersIcon,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
} from "@/components/ui/command"

export function CommandPalette() {
  const [open, setOpen] = React.useState(false)
  const [query, setQuery] = React.useState("")
  const router = useRouter()

  React.useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault()
        setOpen((prev) => !prev)
      }
    }
    document.addEventListener("keydown", down)
    return () => document.removeEventListener("keydown", down)
  }, [])

  function navigate(path: string) {
    setOpen(false)
    setQuery("")
    router.push(path)
  }

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="min-w-0 max-w-xs flex-1 shrink justify-between text-muted-foreground"
        onClick={() => setOpen(true)}
      >
        <span className="flex min-w-0 items-center gap-2">
          <SearchIcon data-icon="inline-start" />
          <span className="truncate">Search PESCE peers, teams, posts...</span>
        </span>
        <kbd className="hidden shrink-0 rounded border bg-muted px-1.5 py-0.5 font-mono text-[10px] sm:inline-block">
          ⌘K
        </kbd>
      </Button>

      <CommandDialog
        open={open}
        onOpenChange={setOpen}
        title="Search Orbitin"
        description="Jump to sections, search students, teams, or resources."
      >
        <Command>
          <CommandInput
            placeholder="Type a section or search query..."
            value={query}
            onValueChange={setQuery}
          />
          <CommandList>
            <CommandEmpty>No matching commands.</CommandEmpty>

            {query.trim().length > 0 && (
              <>
                <CommandGroup heading="Search Campus With Query">
                  <CommandItem onSelect={() => navigate(`/discover?q=${encodeURIComponent(query.trim())}`)}>
                    <CompassIcon />
                    Search students for &ldquo;{query.trim()}&rdquo;
                  </CommandItem>
                  <CommandItem onSelect={() => navigate(`/teamup?q=${encodeURIComponent(query.trim())}`)}>
                    <UsersIcon />
                    Search TeamUp for &ldquo;{query.trim()}&rdquo;
                  </CommandItem>
                  <CommandItem onSelect={() => navigate(`/community?q=${encodeURIComponent(query.trim())}`)}>
                    <MessagesSquareIcon />
                    Search Community Q&amp;A for &ldquo;{query.trim()}&rdquo;
                  </CommandItem>
                  <CommandItem onSelect={() => navigate(`/resources?q=${encodeURIComponent(query.trim())}`)}>
                    <BookOpenIcon />
                    Search Resources for &ldquo;{query.trim()}&rdquo;
                  </CommandItem>
                </CommandGroup>
                <CommandSeparator />
              </>
            )}

            <CommandGroup heading="Navigate">
              <CommandItem onSelect={() => navigate("/dashboard")}>
                <LayoutDashboardIcon />
                Dashboard
                <CommandShortcut>G D</CommandShortcut>
              </CommandItem>
              <CommandItem onSelect={() => navigate("/discover")}>
                <CompassIcon />
                Discover Students
              </CommandItem>
              <CommandItem onSelect={() => navigate("/mentorship")}>
                <GraduationCapIcon />
                Mentorship
              </CommandItem>
              <CommandItem onSelect={() => navigate("/teamup")}>
                <UsersIcon />
                TeamUp
              </CommandItem>
              <CommandItem onSelect={() => navigate("/community")}>
                <MessagesSquareIcon />
                Community
              </CommandItem>
              <CommandItem onSelect={() => navigate("/resources")}>
                <BookOpenIcon />
                Learning Resources
              </CommandItem>
              <CommandItem onSelect={() => navigate("/messages")}>
                <MessageSquareIcon />
                Messages
              </CommandItem>
              <CommandItem onSelect={() => navigate("/notifications")}>
                <BellIcon />
                Notifications
              </CommandItem>
              <CommandItem onSelect={() => navigate("/profile")}>
                <UserIcon />
                My Profile
              </CommandItem>
            </CommandGroup>

            <CommandSeparator />

            <CommandGroup heading="Quick Actions">
              <CommandItem onSelect={() => navigate("/teamup/new")}>
                <PlusIcon />
                Create a Team Opportunity
              </CommandItem>
              <CommandItem onSelect={() => navigate("/community?new=1")}>
                <PlusIcon />
                Ask a Community Question
              </CommandItem>
              <CommandItem onSelect={() => navigate("/resources?new=1")}>
                <PlusIcon />
                Share a Learning Resource
              </CommandItem>
            </CommandGroup>
          </CommandList>
        </Command>
      </CommandDialog>
    </>
  )
}
