"use client"

import * as React from "react"
import Link from "next/link"
import { BellIcon, MoonIcon, SunIcon } from "lucide-react"
import { useTheme } from "next-themes"

import { CommandPalette } from "@/components/layout/command-palette"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { getInitials } from "@/lib/utils"
import type { ProfileRow } from "@/lib/auth/session"

type TopBarProps = {
  profile: ProfileRow
  unreadNotifications: number
}

export function TopBar({ profile, unreadNotifications }: TopBarProps) {
  const { resolvedTheme, setTheme } = useTheme()

  return (
    <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between gap-3 border-b bg-background/95 px-4 backdrop-blur-sm">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <SidebarTrigger className="shrink-0" />
        <Separator orientation="vertical" className="h-5 shrink-0" />
        <CommandPalette />
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Toggle color theme"
          onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
        >
          <SunIcon className="scale-100 rotate-0 transition-transform dark:scale-0 dark:-rotate-90" />
          <MoonIcon className="absolute scale-0 rotate-90 transition-transform dark:scale-100 dark:rotate-0" />
        </Button>

        <Button
          variant="ghost"
          size="sm"
          render={<Link href="/notifications" />}
          nativeButton={false}
          aria-label="Notifications"
        >
          <BellIcon data-icon="inline-start" />
          {unreadNotifications > 0 && (
            <Badge variant="default" className="shrink-0 whitespace-nowrap px-1.5 py-0 text-[10px]">
              {unreadNotifications > 99 ? "99+" : unreadNotifications}
            </Badge>
          )}
        </Button>

        <Button
          variant="ghost"
          size="icon"
          render={<Link href="/profile" />}
          nativeButton={false}
          aria-label="My Profile"
        >
          <Avatar className="size-7">
            <AvatarImage src={profile.avatar_url ?? undefined} alt={profile.full_name} />
            <AvatarFallback>{getInitials(profile.full_name)}</AvatarFallback>
          </Avatar>
        </Button>
      </div>
    </header>
  )
}
