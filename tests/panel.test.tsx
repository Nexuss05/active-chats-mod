import type { On } from 'claude-code'
import { expect, mock, test } from 'claude-code/testing'

const NOW = Date.parse('2026-12-27T00:00:00Z')
const PANE = {
  plugin: 'chat-attive',
  component: 'Pane',
  requestId: 'chat-attive',
  props: {
    title: 'Chat attive',
    isFocused: false,
    bodyColumns: 44,
    placement: 'dock',
    scroll: { offset: 0, bodyRows: 40 },
    view: {},
  },
} as const

const row = (id: string, cwd: string, state: string, at = NOW - 60_000) => ({
  sessionId: `local_${id}`,
  title: `Titolo ${id}`,
  cwd,
  state,
  isArchived: false,
  lastActivityAt: new Date(at).toISOString(),
  link: `claude://claude.ai/epitaxy/local_${id}`,
})

const OTHERS = [
  row('a', '/p/Driftwood', 'working'),
  row('b', '/p/Field Notes', 'unread'),
  row('c', '/p/Lantern/.claude/worktrees/x1', 'needs_input'),
  row('d', '/p/Old Barn', 'idle', NOW - 3 * 86_400_000),
  row('e', '/p/Pebble', 'idle'),
]

const app = (
  on: On,
  list: () => unknown,
  isOnScreen = true,
  onOpen: () => void = () => {},
) => {
  const ran: string[][] = []
  const clock = mock.clock(on, { now: NOW })
  mock.store(on)
  mock.env(on, { __CFBundleIdentifier: 'com.example.claude' })
  on('command.register', () => ({ value: { command: 'chat-attive' } }))
  on('ui.open', () => {
    onOpen()

    return { value: { isPlaced: true } }
  })
  on('ui.panes', () => ({
    value: [
      { id: 'chat-attive', title: '', isShown: true, isFocused: false, isPlaced: true },
    ],
  }))
  on('ui.log', () => ({ value: undefined }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('process.run', (_, e) => {
    ran.push([...e.argv])

    return {
      value: {
        exitCode: 0,
        stdout: '',
        stderr: '',
        isStdoutTruncated: false,
        isStderrTruncated: false,
      },
    }
  })
  on('mcp.call', (_, e) => {
    const answer =
      e.tool === 'get_window_layout'
        ? { this_session: { on_screen: isOnScreen } }
        : e.tool === 'get_session'
          ? row('me', '/p/Downloads', 'unread')
          : list()

    return {
      value: {
        content: [{ type: 'text', text: JSON.stringify(answer) }],
        isError: false,
      },
    }
  })

  return { ran, clock }
}

const START = { cwd: '/', surface: null, isInteractive: false } as const

test('news light up yellow, first; working and quiet chats do not', async ($, on) => {
  const { clock } = app(on, () => OTHERS)
  await $.session.start(START)
  await clock.settle()
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })

  const texts = (await ui.findAll({ type: 'Text' })).map(one => one.text)
  const at = (text: string) => texts.indexOf(text)
  expect(at('NOVITÀ · 2')).toBeGreaterThan(-1)
  expect(at('TI ASPETTA')).toBeGreaterThan(-1)
  expect(at('Lantern')).toBeLessThan(at('Field Notes'))
  expect(at('Field Notes')).toBeLessThan(at('Driftwood'))
  expect(at('Pebble')).toBeGreaterThan(at('Driftwood'))
  expect(at('Old Barn')).toBe(-1)

  const lit = (await ui.findAll({ type: 'Box' })).filter(
    box => box.props.backgroundColor === '#FFD23F',
  )
  // The two chats and the header's count.
  expect(lit.length).toBe(3)
  await ui.unmount()
})

test('nothing is laid over the header, and both counts are written', async ($, on) => {
  const { clock } = app(on, () => OTHERS)
  await $.session.start(START)
  await clock.settle()
  for (const placement of ['dock', 'widget'] as const) {
    const ui = await $.ui.mount({
      ...PANE,
      props: { ...PANE.props, placement },
      surface: 'desktop',
    })
    const boxes = await ui.findAll({ type: 'Box' })
    expect(boxes.filter(box => box.props.position === 'absolute')).toEqual([])
    const texts = (await ui.findAll({ type: 'Text' })).map(one => one.text)
    expect(texts.slice(0, 4)).toEqual(['1', 'AL LAVORO', '2', 'NOVITÀ'])
    await ui.unmount()
  }
})

test('the chat on screen is marked, never yellow and not a button', async ($, on) => {
  const { clock } = app(on, () => OTHERS)
  await $.session.start(START)
  await clock.settle()
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })

  expect(await ui.find({ type: 'Text', text: /SEI QUI/ })).toBeDefined()
  expect(await ui.find({ key: 'local_me' })).toBeUndefined()
  await ui.unmount()
})

test('a press opens that chat in the app this one runs in', async ($, on) => {
  const { ran, clock } = app(on, () => OTHERS)
  await $.session.start(START)
  await clock.settle()
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  await ui.press({ key: 'local_b' })

  expect(ran).toEqual([
    [
      '/usr/bin/open',
      '-b',
      'com.example.claude',
      'claude://claude.ai/epitaxy/local_b',
    ],
  ])
  await ui.unmount()
})

for (const isOnScreen of [true, false]) {
  test(`a chat that finishes ${isOnScreen ? 'turns yellow by itself' : 'is not read while out of view'}`, async ($, on) => {
    let state = 'working'
    let reads = 0
    const { clock } = app(
      on,
      () => {
        reads++

        return [row('a', '/p/Driftwood', state)]
      },
      isOnScreen,
    )
    await $.session.start(START)
    await clock.settle()
    const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
    const isLit = async () =>
      (await ui.findAll({ type: 'Box' })).some(
        box => box.props.backgroundColor === '#FFD23F',
      )
    expect(await isLit()).toBe(false)

    state = 'unread'
    await clock.advance(6000)
    expect(await isLit()).toBe(isOnScreen)
    expect(reads).toBe(isOnScreen ? 2 : 1)

    // Read by the person: the app says idle, and the yellow goes.
    state = 'idle'
    await clock.advance(6000)
    expect(await isLit()).toBe(false)
    await ui.unmount()
  })
}

test('two projects never share an icon, and keep theirs', async ($, on) => {
  const names = ['Coral Reef', 'Driftwood', 'Orbit', 'Field Notes']
  let list = names.map((name, i) => row(`p${i}`, `/p/${name}`, 'idle'))
  const { clock } = app(on, () => list)
  const icons = async () => {
    await $.session.start(START)
    await clock.settle()
    const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
    const found = (await ui.findAll({ type: 'Svg' })).map(one => one.props.source)
    await ui.unmount()

    return found
  }

  const before = await icons()
  // The header's two, this chat's own icon, and one for each project.
  expect(before.length).toBe(names.length + 3)
  expect(new Set(before).size).toBe(before.length)

  list = [row('new', '/p/Beacon', 'idle'), ...list]
  const after = await icons()
  expect(before.filter(icon => !after.includes(icon))).toEqual([])
})

test('a list that is not ready at the start is tried again', async ($, on) => {
  let opened = 0
  let isReady = false
  const { clock } = app(on, () => {
    if (!isReady) throw new Error('not connected')

    return OTHERS
  }, true, () => opened++)
  await $.session.start(START)
  await clock.settle()
  expect(opened).toBe(0)

  isReady = true
  await clock.advance(6000)
  expect(opened).toBe(1)
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  expect(await ui.find({ type: 'Text', text: /Field Notes/ })).toBeDefined()
  await ui.unmount()
})

test('it draws as a widget, on every surface and with no chats', async ($, on) => {
  const { clock } = app(on, () => [])
  await $.session.start(START)
  await clock.settle()
  for (const surface of ['terminal', 'desktop', 'vscode', 'mobile'] as const) {
    const ui = await $.ui.mount({ ...PANE, surface })
    expect(await ui.find({ type: 'Text' })).toBeDefined()
    await ui.unmount()
  }
  const ui = await $.ui.mount({
    ...PANE,
    props: { ...PANE.props, placement: 'widget' },
    surface: 'desktop',
  })
  expect(await ui.find({ type: 'Text', text: /NOVITÀ/ })).toBeDefined()
  await ui.unmount()
})
