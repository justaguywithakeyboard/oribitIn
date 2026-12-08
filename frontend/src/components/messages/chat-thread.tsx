"use client"

import * as React from "react"
import Link from "next/link"
import {
  ArrowLeftIcon,
  DownloadIcon,
  FileTextIcon,
  PaperclipIcon,
  SendIcon,
  XIcon,
} from "lucide-react"
import { toast } from "sonner"

import {
  getSignedChatAttachmentUrlAction,
  markConversationReadAction,
  sendMessageAction,
} from "@/actions/messaging"
import {
  Attachment,
  AttachmentAction,
  AttachmentActions,
  AttachmentContent,
  AttachmentDescription,
  AttachmentGroup,
  AttachmentMedia,
  AttachmentTitle,
} from "@/components/ui/attachment"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Bubble, BubbleContent } from "@/components/ui/bubble"
import { Button } from "@/components/ui/button"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupTextarea,
} from "@/components/ui/input-group"
import { Marker, MarkerContent } from "@/components/ui/marker"
import {
  Message,
  MessageAvatar,
  MessageContent,
  MessageFooter,
  MessageHeader,
} from "@/components/ui/message"
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from "@/components/ui/message-scroller"
import { Spinner } from "@/components/ui/spinner"
import { createClient } from "@/lib/supabase/client"
import { getInitials } from "@/lib/utils"

export type ChatAttachment = {
  path: string
  name: string
  size: number
  mimeType: string
}

export type ChatMessageItem = {
  id: string
  conversation_id: string
  sender_id: string
  body: string
  attachments: ChatAttachment[]
  created_at: string
  sender_name: string
  sender_avatar: string | null
}

type ParticipantInfo = {
  id: string
  full_name: string
  avatar_url: string | null
  username: string
}

function formatDayLabel(iso: string): string {
  const date = new Date(iso)
  const today = new Date()
  if (date.toDateString() === today.toDateString()) return "Today"
  const yesterday = new Date(today)
  yesterday.setDate(today.getDate() - 1)
  if (date.toDateString() === yesterday.toDateString()) return "Yesterday"
  return date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })
}

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })
}

export function ChatThread({
  conversationId,
  title,
  subtitle,
  teamId,
  otherUsername,
  viewerId,
  viewerName,
  viewerAvatar,
  initialMessages,
  participants,
}: {
  conversationId: string
  title: string
  subtitle: string
  teamId: string | null
  otherUsername: string | null
  viewerId: string
  viewerName: string
  viewerAvatar: string | null
  initialMessages: ChatMessageItem[]
  participants: ParticipantInfo[]
}) {
  const [messages, setMessages] = React.useState<ChatMessageItem[]>(initialMessages)
  const [text, setText] = React.useState("")
  const [pendingAttachments, setPendingAttachments] = React.useState<ChatAttachment[]>([])
  const [uploading, setUploading] = React.useState(false)
  const [sending, setSending] = React.useState(false)
  const [typingNames, setTypingNames] = React.useState<string[]>([])

  const fileRef = React.useRef<HTMLInputElement>(null)
  const channelRef = React.useRef<ReturnType<ReturnType<typeof createClient>["channel"]> | null>(
    null
  )
  const lastTypingSentRef = React.useRef<number>(0)

  const participantMap = React.useMemo(
    () => new Map(participants.map((p) => [p.id, p])),
    [participants]
  )

  // Mark conversation read on open
  React.useEffect(() => {
    void markConversationReadAction(conversationId)
  }, [conversationId])

  // Subscribe to single Realtime Broadcast + Presence channel for this conversation
  React.useEffect(() => {
    const supabase = createClient()
    const channel = supabase.channel(`chat:${conversationId}`, {
      config: {
        presence: { key: viewerId },
      },
    })

    channel
      .on("broadcast", { event: "new_message" }, ({ payload }) => {
        const incoming = payload as ChatMessageItem
        setMessages((prev) =>
          prev.some((m) => m.id === incoming.id) ? prev : [...prev, incoming]
        )
        if (incoming.sender_id !== viewerId) {
          void markConversationReadAction(conversationId)
        }
      })
      .on("presence", { event: "sync" }, () => {
        const state = channel.presenceState<{ name?: string; typing?: boolean }>()
        const activeTypers: string[] = []
        for (const [uid, presences] of Object.entries(state)) {
          if (uid === viewerId) continue
          const latest = presences[presences.length - 1]
          if (latest?.typing && latest.name) {
            activeTypers.push(latest.name)
          }
        }
        setTypingNames(activeTypers)
      })
      .subscribe(async (status) => {
        if (status === "SUBSCRIBED") {
          await channel.track({ name: viewerName, typing: false })
        }
      })

    channelRef.current = channel
    return () => {
      channelRef.current = null
      void supabase.removeChannel(channel)
    }
  }, [conversationId, viewerId, viewerName])

  function broadcastTyping(isTyping: boolean) {
    const now = Date.now()
    if (isTyping && now - lastTypingSentRef.current < 400) return
    lastTypingSentRef.current = now
    void channelRef.current?.track({ name: viewerName, typing: isTyping })
  }

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 10 * 1024 * 1024) {
      toast.error("Attachments must be 10 MB or smaller.")
      return
    }
    setUploading(true)
    try {
      const supabase = createClient()
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_")
      const path = `${conversationId}/${viewerId}/${Date.now()}-${safeName}`
      const { error } = await supabase.storage.from("chat-attachments").upload(path, file)
      if (error) {
        toast.error(error.message)
      } else {
        setPendingAttachments((prev) => [
          ...prev,
          {
            path,
            name: file.name,
            size: file.size,
            mimeType: file.type || "application/octet-stream",
          },
        ])
      }
    } finally {
      setUploading(false)
      if (fileRef.current) fileRef.current.value = ""
    }
  }

  async function handleSend(e?: React.FormEvent) {
    e?.preventDefault()
    if (sending || (!text.trim() && pendingAttachments.length === 0)) return

    setSending(true)
    broadcastTyping(false)
    const bodyToSend = text.trim()
    const attachmentsToSend = pendingAttachments

    const res = await sendMessageAction({
      conversation_id: conversationId,
      body: bodyToSend,
      attachments: attachmentsToSend,
    })

    setSending(false)
    if (res.error || !res.message) {
      toast.error(res.error ?? "Failed to send message.")
      return
    }

    const sender = participantMap.get(viewerId)
    const createdItem: ChatMessageItem = {
      id: res.message.id,
      conversation_id: conversationId,
      sender_id: viewerId,
      body: res.message.body,
      attachments: attachmentsToSend,
      created_at: res.message.created_at,
      sender_name: sender?.full_name ?? viewerName,
      sender_avatar: sender?.avatar_url ?? viewerAvatar,
    }

    setMessages((prev) =>
      prev.some((m) => m.id === createdItem.id) ? prev : [...prev, createdItem]
    )
    setText("")
    setPendingAttachments([])

    void channelRef.current?.send({
      type: "broadcast",
      event: "new_message",
      payload: createdItem,
    })
  }

  async function handleDownloadAttachment(att: ChatAttachment) {
    const res = await getSignedChatAttachmentUrlAction(att.path)
    if (res.error || !res.signedUrl) {
      toast.error(res.error ?? "Could not open attachment.")
      return
    }
    window.open(res.signedUrl, "_blank", "noopener,noreferrer")
  }

  return (
    <div className="flex h-[calc(100svh-9.5rem)] min-h-96 flex-col rounded-xl border bg-card">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 border-b px-4 py-3">
        <div className="flex min-w-0 items-center gap-3">
          <Button
            variant="ghost"
            size="icon-sm"
            className="lg:hidden"
            aria-label="Back to messages"
            render={<Link href="/messages" />}
            nativeButton={false}
          >
            <ArrowLeftIcon />
          </Button>
          <div className="min-w-0">
            <h2 className="truncate text-base font-semibold">
              {otherUsername ? (
                <Link href={`/u/${otherUsername}`} className="hover:underline">
                  {title}
                </Link>
              ) : (
                title
              )}
            </h2>
            <p className="truncate text-xs text-muted-foreground">
              {typingNames.length > 0
                ? `${typingNames.join(", ")} typing...`
                : subtitle}
            </p>
          </div>
        </div>

        {teamId && (
          <Button
            variant="outline"
            size="xs"
            className="shrink-0"
            render={<Link href={`/teamup/${teamId}`} />}
            nativeButton={false}
          >
            View Team
          </Button>
        )}
      </div>

      {/* Scrollable Thread using @shadcn chat primitives */}
      <div className="min-h-0 flex-1 px-4 py-3">
        <MessageScrollerProvider autoScroll defaultScrollPosition="end">
          <MessageScroller>
            <MessageScrollerViewport>
              <MessageScrollerContent className="gap-4 py-2">
                {messages.length === 0 ? (
                  <MessageScrollerItem messageId="empty-marker">
                    <Marker variant="separator">
                      <MarkerContent>Start the conversation below</MarkerContent>
                    </Marker>
                  </MessageScrollerItem>
                ) : (
                  messages.map((msg, idx) => {
                    const isMine = msg.sender_id === viewerId
                    const dayLabel = formatDayLabel(msg.created_at)
                    const prevDayLabel =
                      idx > 0 ? formatDayLabel(messages[idx - 1].created_at) : null
                    const showDayMarker = idx === 0 || dayLabel !== prevDayLabel

                    return (
                      <React.Fragment key={msg.id}>
                        {showDayMarker && (
                          <MessageScrollerItem messageId={`day-${msg.id}`}>
                            <Marker variant="separator">
                              <MarkerContent>{dayLabel}</MarkerContent>
                            </Marker>
                          </MessageScrollerItem>
                        )}
                        <MessageScrollerItem
                          messageId={msg.id}
                          scrollAnchor={isMine}
                        >
                          <Message align={isMine ? "end" : "start"}>
                            <MessageAvatar>
                              <Avatar className="size-8">
                                <AvatarImage
                                  src={msg.sender_avatar ?? undefined}
                                  alt={msg.sender_name}
                                />
                                <AvatarFallback>{getInitials(msg.sender_name)}</AvatarFallback>
                              </Avatar>
                            </MessageAvatar>
                            <MessageContent>
                              <MessageHeader>{msg.sender_name}</MessageHeader>
                              {msg.body && (
                                <Bubble
                                  variant={isMine ? "default" : "muted"}
                                  align={isMine ? "end" : "start"}
                                >
                                  <BubbleContent className="whitespace-pre-wrap">
                                    {msg.body}
                                  </BubbleContent>
                                </Bubble>
                              )}
                              {msg.attachments.length > 0 && (
                                <AttachmentGroup>
                                  {msg.attachments.map((att) => (
                                    <Attachment key={att.path} state="done" size="sm">
                                      <AttachmentMedia variant="icon">
                                        <FileTextIcon />
                                      </AttachmentMedia>
                                      <AttachmentContent>
                                        <AttachmentTitle>{att.name}</AttachmentTitle>
                                        <AttachmentDescription>
                                          {Math.max(1, Math.round(att.size / 1024))} KB
                                        </AttachmentDescription>
                                      </AttachmentContent>
                                      <AttachmentActions>
                                        <AttachmentAction
                                          aria-label={`Download ${att.name}`}
                                          onClick={() => handleDownloadAttachment(att)}
                                        >
                                          <DownloadIcon />
                                        </AttachmentAction>
                                      </AttachmentActions>
                                    </Attachment>
                                  ))}
                                </AttachmentGroup>
                              )}
                              <MessageFooter>{formatTime(msg.created_at)}</MessageFooter>
                            </MessageContent>
                          </Message>
                        </MessageScrollerItem>
                      </React.Fragment>
                    )
                  })
                )}
              </MessageScrollerContent>
            </MessageScrollerViewport>
            <MessageScrollerButton />
          </MessageScroller>
        </MessageScrollerProvider>
      </div>

      {/* Composer */}
      <form onSubmit={handleSend} className="flex flex-col gap-2 border-t p-3">
        {pendingAttachments.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {pendingAttachments.map((att) => (
              <Badge key={att.path} variant="secondary" className="max-w-full gap-1">
                <span className="min-w-0 truncate">{att.name}</span>
                <button
                  type="button"
                  className="shrink-0"
                  aria-label="Remove attachment"
                  onClick={() =>
                    setPendingAttachments((prev) => prev.filter((a) => a.path !== att.path))
                  }
                >
                  <XIcon className="size-3" />
                </button>
              </Badge>
            ))}
          </div>
        )}

        <input
          ref={fileRef}
          type="file"
          className="hidden"
          onChange={handleFileSelect}
        />

        <InputGroup>
          <InputGroupTextarea
            rows={2}
            placeholder="Write a message... (Enter to send, Shift+Enter for new line)"
            value={text}
            onChange={(e) => {
              setText(e.target.value)
              broadcastTyping(e.target.value.trim().length > 0)
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault()
                void handleSend()
              }
            }}
          />
          <InputGroupAddon align="block-end" className="justify-between">
            <InputGroupButton
              type="button"
              variant="ghost"
              size="xs"
              disabled={uploading}
              onClick={() => fileRef.current?.click()}
            >
              {uploading ? <Spinner data-icon="inline-start" /> : <PaperclipIcon data-icon="inline-start" />}
              Attach
            </InputGroupButton>

            <InputGroupButton
              type="submit"
              variant="default"
              size="sm"
              disabled={sending || (!text.trim() && pendingAttachments.length === 0)}
            >
              {sending ? <Spinner data-icon="inline-start" /> : <SendIcon data-icon="inline-start" />}
              Send
            </InputGroupButton>
          </InputGroupAddon>
        </InputGroup>
      </form>
    </div>
  )
}
