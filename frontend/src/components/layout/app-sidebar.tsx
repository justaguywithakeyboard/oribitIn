"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import {
  BellIcon,
  BookOpenIcon,
  ChevronsUpDownIcon,
  CompassIcon,
  GraduationCapIcon,
  LayoutDashboardIcon,
  LogOutIcon,
  MessageSquareIcon,
  MessagesSquareIcon,
  ShieldAlertIcon,
  UserCheckIcon,
  UserIcon,
  UsersIcon,
} from "lucide-react"
import { toast } from "sonner"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from "@/components/ui/sidebar"
import { COLLEGE_SHORT } from "@/lib/constants/pesce"
import { createClient } from "@/lib/supabase/client"
import { getInitials } from "@/lib/utils"
import type { ProfileRow } from "@/lib/auth/session"

type AppSidebarProps = {
  profile: ProfileRow
  unreadMessages: number
  unreadNotifications: number
}

const primaryNav = [
  { title: "Dashboard", href: "/dashboard", icon: LayoutDashboardIcon },
  { title: "Discover", href: "/discover", icon: CompassIcon },
  { title: "Mentorship", href: "/mentorship", icon: GraduationCapIcon },
  { title: "TeamUp", href: "/teamup", icon: UsersIcon },
]

const communityNav = [
  { title: "Community", href: "/community", icon: MessagesSquareIcon },
  { title: "Resources", href: "/resources", icon: BookOpenIcon },
]

const personalNav = [
  { title: "Messages", href: "/messages", icon: MessageSquareIcon, badgeKey: "messages" as const },
  { title: "Notifications", href: "/notifications", icon: BellIcon, badgeKey: "notifications" as const },
  { title: "Profile", href: "/profile", icon: UserIcon },
]

export function AppSidebar({
  profile,
  unreadMessages,
  unreadNotifications,
}: AppSidebarProps) {
  const pathname = usePathname()
  const router = useRouter()

  async function handleSignOut() {
    const supabase = createClient()
    await supabase.auth.signOut()
    toast.success("Signed out of Orbitin")
    router.refresh()
    router.push("/login")
  }

  const isMod = profile.role === "moderator" || profile.role === "admin"

  return (
    <Sidebar collapsible="icon" variant="inset">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" render={<Link href="/dashboard" />}>
              <div className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <CompassIcon />
              </div>
              <div className="grid flex-1 text-left text-sm leading-tight">
                <span className="truncate font-semibold">Orbitin</span>
                <span className="truncate text-xs text-muted-foreground">{COLLEGE_SHORT}</span>
              </div>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Explore &amp; Connect</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {primaryNav.map((item) => {
                const Icon = item.icon
                const active = pathname === item.href || pathname.startsWith(`${item.href}/`)
                return (
                  <SidebarMenuItem key={item.href}>
                    <SidebarMenuButton
                      isActive={active}
                      tooltip={item.title}
                      render={<Link href={item.href} />}
                    >
                      <Icon />
                      <span>{item.title}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                )
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel>Knowledge</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {communityNav.map((item) => {
                const Icon = item.icon
                const active = pathname === item.href || pathname.startsWith(`${item.href}/`)
                return (
                  <SidebarMenuItem key={item.href}>
                    <SidebarMenuButton
                      isActive={active}
                      tooltip={item.title}
                      render={<Link href={item.href} />}
                    >
                      <Icon />
                      <span>{item.title}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                )
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel>Inbox &amp; You</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {personalNav.map((item) => {
                const Icon = item.icon
                const active = pathname === item.href || pathname.startsWith(`${item.href}/`)
                const count =
                  item.badgeKey === "messages"
                    ? unreadMessages
                    : item.badgeKey === "notifications"
                      ? unreadNotifications
                      : 0
                return (
                  <SidebarMenuItem key={item.href}>
                    <SidebarMenuButton
                      isActive={active}
                      tooltip={item.title}
                      render={<Link href={item.href} />}
                    >
                      <Icon />
                      <span>{item.title}</span>
                    </SidebarMenuButton>
                    {count > 0 && <SidebarMenuBadge>{count > 99 ? "99+" : count}</SidebarMenuBadge>}
                  </SidebarMenuItem>
                )
              })}

              {isMod && (
                <SidebarMenuItem>
                  <SidebarMenuButton
                    isActive={pathname.startsWith("/moderation")}
                    tooltip="Moderation"
                    render={<Link href="/moderation" />}
                  >
                    <ShieldAlertIcon />
                    <span>Moderation</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              )}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <SidebarMenuButton
                    size="lg"
                    className="data-open:bg-sidebar-accent data-open:text-sidebar-accent-foreground"
                  />
                }
              >
                <Avatar className="size-8">
                  <AvatarImage src={profile.avatar_url ?? undefined} alt={profile.full_name} />
                  <AvatarFallback>{getInitials(profile.full_name)}</AvatarFallback>
                </Avatar>
                <div className="grid flex-1 text-left text-sm leading-tight">
                  <span className="truncate font-medium">{profile.full_name}</span>
                  <span className="truncate text-xs text-muted-foreground">
                    {profile.department} · Year {profile.academic_year}
                  </span>
                </div>
                <ChevronsUpDownIcon className="ml-auto" />
              </DropdownMenuTrigger>
              <DropdownMenuContent side="top" align="end" className="w-56">
                <DropdownMenuGroup>
                  <DropdownMenuLabel>{profile.username}</DropdownMenuLabel>
                  <DropdownMenuItem render={<Link href="/profile" />}>
                    <UserIcon />
                    Edit Profile &amp; Safety
                  </DropdownMenuItem>
                  <DropdownMenuItem render={<Link href={`/u/${profile.username}`} />}>
                    <UserCheckIcon />
                    View Public Profile
                  </DropdownMenuItem>
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
                <DropdownMenuGroup>
                  <DropdownMenuItem variant="destructive" onClick={handleSignOut}>
                    <LogOutIcon />
                    Sign Out
                  </DropdownMenuItem>
                </DropdownMenuGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}
