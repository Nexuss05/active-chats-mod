import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Board, Chat } from '../types'
import {
  INK,
  PAPER,
  YELLOW,
  assignLooks,
  newsSvg,
  objectSvg,
  workingSvg,
} from './aura'
import { chatsOf, isNews } from './chats'
import type { SessionRow } from './chats'

const PANE = 'chat-attive'
const TITLE = 'Chat attive'
const EVERY_MS = 6000
const APP = 'ccd_session_mgmt'
const WINDOW = 'ccd_window'
// About two minutes: past that this session has no list (a terminal, say).
const MAX_MISSES = 20

const board = atom(
  { plugin: 'chat-attive', key: 'board' } as const,
  { chats: [], error: null, isLoaded: false } as Board,
  { shape: 'board-1' },
)

const LABEL: Record<Chat['state'], string> = {
  waiting: 'TI ASPETTA',
  failed: 'ERRORE',
  news: 'FINITO',
  working: '',
  idle: '',
}

const ask = async (
  $: EngineInterface,
  server: string,
  tool: string,
  args: Record<string, unknown>,
): Promise<unknown> => {
  const { content, isError } = await $.mcp.call(server, tool, args)
  const text = content.filter(block => block.type === 'text').pop()?.text ?? ''
  if (isError) throw new Error(text.slice(0, 200) || `${tool} non risponde`)

  return JSON.parse(text)
}

/** Every open chat shares the store, so a project looks the same in them all. */
const withLooks = async ($: EngineInterface, chats: Chat[]): Promise<Chat[]> => {
  const stored = await $.store.get('looks')
  const held = (stored ?? {}) as Record<string, number>
  const looks = assignLooks(
    held,
    chats.map(chat => chat.project),
  )
  if (Object.keys(looks).length > Object.keys(held).length) {
    await $.store.set('looks', looks)
  }

  return chats.map(chat => ({ ...chat, look: looks[chat.project] ?? 0 }))
}

const load = async ($: EngineInterface): Promise<Board> => {
  try {
    const [others, here, now] = await Promise.all([
      ask($, APP, 'list_sessions', { limit: 60 }),
      ask($, APP, 'get_session', { session_id: 'self' }).catch(() => null),
      $.clock.now(),
    ])
    if (!Array.isArray(others)) throw new Error('elenco chat non leggibile')

    return {
      chats: await withLooks(
        $,
        chatsOf(others as SessionRow[], here as SessionRow | null, now),
      ),
      error: null,
      isLoaded: true,
    }
  } catch (error) {
    return {
      chats: [],
      error: error instanceof Error ? error.message : String(error),
      isLoaded: true,
    }
  }
}

/**
 * Whether this chat is in view. Every open chat runs its own copy of the mod,
 * so the ones nobody is looking at must not read the whole list.
 */
const isOnScreen = async ($: EngineInterface): Promise<boolean> => {
  try {
    const layout = (await ask($, WINDOW, 'get_window_layout', {})) as {
      this_session?: { on_screen?: boolean }
    }

    return layout.this_session?.on_screen !== false
  } catch {
    return true
  }
}

let isBusy = false

/** Reads the chats again; writes, and so redraws, only what changed. */
const refresh = async ($: EngineInterface): Promise<void> => {
  if (isBusy) return
  isBusy = true
  try {
    const next = await load($)
    const held = await read($, board)
    // One missed read keeps the list that is up.
    if (next.error && held.chats.length > 0) return
    if (JSON.stringify(next) !== JSON.stringify(held)) {
      await update($, board, () => next)
    }
  } finally {
    isBusy = false
  }
}

const openChat = async ($: EngineInterface, chat: Chat): Promise<void> => {
  if (!chat.link.startsWith('claude://')) {
    $.ui.toast('Questa chat non ha un link: aprila dalla barra a sinistra.')

    return
  }
  // Copies of the app share the link's scheme: name the one this chat runs in.
  const app = await $.env.get('__CFBundleIdentifier')
  const { exitCode, stderr } = await $.process.run([
    '/usr/bin/open',
    ...(app ? ['-b', app] : []),
    chat.link,
  ])
  if (exitCode !== 0) $.ui.toast(`Chat non aperta: ${stderr.slice(0, 160)}`)
  $.clock.after(1200, () => void refresh($))
}

let isUp = false
let misses = 0

/**
 * Opens the panel once the app answers with its chats. At the start of a
 * session its server may not be connected yet, so a miss is tried again.
 */
const bringUp = async ($: EngineInterface): Promise<void> => {
  const first = await load($)
  if (first.error) {
    misses++
    $.ui.log(`chat-attive: ${first.error}`, { to: 'debug' })

    return
  }
  isUp = true
  await update($, board, () => first)
  await $.ui.open({ id: PANE, title: TITLE })
}

const tick = async ($: EngineInterface): Promise<void> => {
  if (!isUp) {
    if (misses < MAX_MISSES) await bringUp($)

    return
  }
  const panes = await $.ui.panes()
  if (!panes.some(pane => pane.id === PANE)) return
  if (await isOnScreen($)) await refresh($)
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: 'chat-attive',
      description: 'Apre il pannello con le chat attive',
    })
    // Not awaited: the first prompt must not wait for the list.
    void tick($)
    $.clock.every(EVERY_MS, () => void tick($))

    return next(e)
  })

  on('command.run', { command: 'chat-attive' }, async $ => {
    isUp = true
    await $.ui.open({ id: PANE, title: TITLE })
    await refresh($)

    return { text: 'Pannello delle chat attive aperto.' }
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const { chats, error, isLoaded } = await read($, board)
    const news = chats.filter(isNews)
    const working = chats.filter(chat => chat.state === 'working')
    const idle = chats.filter(chat => chat.state === 'idle')

    if (e.surface === 'terminal') {
      const { Box, Text } = $.ui.resolve(e)

      return (
        <Box flexDirection="column">
          {[...news, ...working, ...idle].map(chat => (
            <Text color={isNews(chat) ? 'warning' : 'text'} wrap="truncate-end">
              {chat.project} · {chat.title}
            </Text>
          ))}
        </Box>
      )
    }

    const { Box, Text, Svg, Button } = $.ui.resolve(e)

    // Everything in the flow, nothing laid over: an absolute Box paints over its
    // siblings here, and an Svg has no width that follows the panel's.
    const tile = (name: string, count: number, art: string, isLit: boolean) => (
      <Box
        width="50%"
        flexShrink={1}
        minWidth={0}
        alignItems="center"
        gap="sm"
        paddingX="sm"
        paddingY="sm"
        borderStyle="round"
        borderColor={isLit ? YELLOW : INK}
        backgroundColor={isLit ? YELLOW : INK}
      >
        <Svg source={art} alt=" " width={40} height={40} />
        <Box flexDirection="column" flexGrow={1} flexShrink={1} minWidth={0}>
          <Text
            size="title"
            weight="bold"
            tabular
            color={isLit ? INK : PAPER}
          >
            {String(count)}
          </Text>
          <Text
            size="caption"
            weight="semibold"
            mono
            color={isLit ? INK : PAPER}
          >
            {name}
          </Text>
        </Box>
      </Box>
    )

    const header = (
      <Box gap="sm" width="100%">
        {tile('AL LAVORO', working.length, workingSvg(working.length > 0), false)}
        {tile('NOVITÀ', news.length, newsSvg(), news.length > 0)}
      </Box>
    )

    const row = (chat: Chat) => {
      const isLit = isNews(chat)
      const ink = isLit ? { color: INK } : {}
      const mark = chat.isHere ? 'SEI QUI' : LABEL[chat.state]
      const card = (
        <Box
          alignItems="center"
          gap="sm"
          paddingX="sm"
          paddingY="xs"
          width="100%"
          borderStyle="round"
          borderColor={isLit ? YELLOW : 'promptBorder'}
          {...(isLit ? { backgroundColor: YELLOW } : {})}
        >
          <Svg
            source={objectSvg(chat.look, chat.state === 'working')}
            alt=" "
            width={34}
            height={34}
          />
          <Box flexDirection="column" flexGrow={1} flexShrink={1} minWidth={0}>
            <Text weight="semibold" wrap="truncate-end" {...ink}>
              {chat.project}
            </Text>
            <Text
              size="footnote"
              wrap="truncate-end"
              dimColor={!isLit}
              {...ink}
            >
              {chat.title}
            </Text>
          </Box>
          {mark !== '' && (
            <Box flexShrink={0}>
              <Text
                size="caption"
                weight="semibold"
                mono
                dimColor={!isLit}
                {...ink}
              >
                {mark}
              </Text>
            </Box>
          )}
        </Box>
      )

      return chat.isHere ? (
        card
      ) : (
        <Button
          key={chat.id}
          plain
          label={`${chat.project}, ${chat.title}${mark && `, ${mark.toLowerCase()}`}`}
          onPress={() => openChat($, chat)}
        >
          {card}
        </Button>
      )
    }

    const section = (name: string, list: readonly Chat[]) =>
      list.length > 0 && (
        <Box flexDirection="column" gap="xs">
          <Text size="caption" weight="bold" mono dimColor>
            {name} · {String(list.length)}
          </Text>
          {list.map(row)}
        </Box>
      )

    // A minimized pane: the two numbers, and what is waiting to be read.
    if (e.props.placement === 'widget') {
      return (
        <Box flexDirection="column" gap="sm">
          {header}
          {news.slice(0, 4).map(row)}
        </Box>
      )
    }

    return (
      <Box flexDirection="column" gap="md">
        {header}
        {error !== null && (
          <Text color="error">Non riesco a leggere le chat: {error}</Text>
        )}
        {!isLoaded && <Text dimColor>Carico le chat…</Text>}
        {isLoaded && error === null && chats.length === 0 && (
          <Text dimColor>Nessuna chat attiva.</Text>
        )}
        {section('NOVITÀ', news)}
        {section('AL LAVORO', working)}
        {section('FERME, ULTIME 24 ORE', idle)}
      </Box>
    )
  })
}
