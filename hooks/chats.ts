import type { Chat, ChatState } from '../types'

const DAY_MS = 24 * 60 * 60 * 1000

/** The fields of a `list_sessions` / `get_session` row this panel reads. */
export type SessionRow = {
  sessionId?: string
  title?: string
  cwd?: string
  state?: string
  isRunning?: boolean
  isArchived?: boolean
  lastActivityAt?: string
  link?: string
}

/** The folder's name; a worktree goes under the repository it was cut from. */
export const projectOf = (cwd: string | undefined): string => {
  const root = (cwd ?? '').replace(/\/\.claude\/worktrees\/.*$/, '')

  return root.split('/').filter(Boolean).pop() ?? 'Senza cartella'
}

const stateOf = (row: SessionRow): ChatState => {
  if (row.state === 'needs_input') return 'waiting'
  if (row.state === 'failed') return 'failed'
  if (row.state === 'unread') return 'news'
  if (row.state === 'working' || (!row.state && row.isRunning)) return 'working'

  return 'idle'
}

export const isNews = (chat: Chat): boolean =>
  chat.state === 'news' || chat.state === 'waiting' || chat.state === 'failed'

const RANK: Record<ChatState, number> = {
  waiting: 0,
  failed: 1,
  news: 2,
  working: 3,
  idle: 4,
}

/**
 * The chats to show: every one with something going on, and the quiet ones
 * touched in the last day. Sorted by name inside a state, not by time, so a row
 * stays put under the pointer while several chats work at once.
 */
export const chatsOf = (
  others: readonly SessionRow[],
  here: SessionRow | null,
  now: number,
): Chat[] => {
  const seen = new Set<string>()
  const chats: Chat[] = []

  for (const row of here ? [here, ...others] : others) {
    if (!row.sessionId || row.isArchived || seen.has(row.sessionId)) continue
    seen.add(row.sessionId)

    const isHere = row === here
    const state = stateOf(row)
    const isRecent = now - Date.parse(row.lastActivityAt ?? '') < DAY_MS
    if (state === 'idle' && !isRecent && !isHere) continue

    const chat: Chat = {
      id: row.sessionId,
      title: row.title || 'Nuova chat',
      project: projectOf(row.cwd),
      state,
      link: row.link ?? '',
      isHere,
      look: 0,
    }
    // The chat on screen is already being read: it never lights up.
    chats.push(isHere && isNews(chat) ? { ...chat, state: 'idle' } : chat)
  }

  return chats.sort(
    (a, b) =>
      RANK[a.state] - RANK[b.state] ||
      a.project.localeCompare(b.project) ||
      a.title.localeCompare(b.title) ||
      a.id.localeCompare(b.id),
  )
}
