/** Der Verlauf eines nativen Chats aus einem geschlossenen Projekt: Nachrichten und Werkzeuge, ohne Ausgaben und Fragen. */
import { afterEach, expect, it } from 'vitest'
import { useLanguage } from '@src/shared/i18n/current'
import { chatHistory, waitingCall } from '@src/shared/remote/chat-history'
import { historyPage } from '@src/shared/remote/history-page'
import { catalogueTexts } from '@src/shared/prompts/text-of'

type Tool = Record<string, unknown>
const text = (value: string) => ({ kind: 'text-delta', text: value })
const tool = (actionId: string, part: Tool) => ({ kind: 'tool', tool: { actionId, status: 'completed', ...part } })

/** Was das Handy vom Verlauf eines Laufs mit diesen Ereignissen sieht. */
function shown(...events: object[]) {
  const entry = { cwd: '/home/ich/shop', conversation: { history: [{ prompt: 'Los', events }] } }
  const history = chatHistory({ entry } as unknown as Parameters<typeof chatHistory>[0], catalogueTexts('de'))
  return historyPage(history).entries.slice(1)
}
const call = (name: string, target?: string) => ({
  kind: 'tool',
  name,
  subagent: false,
  ...(target !== undefined && { target })
})

it('nennt Werkzeuge zwischen den Nachrichten einmal, mit Name und Ziel, ohne Ausgabe', () => {
  const output = { text: 'Geheime Ausgabe', truncated: false }
  const entries = shown(
    text('Ich '),
    text('lese.'),
    tool('1', { action: 'read', exploration: 'read', target: '/home/ich/shop/src/a.ts', status: 'running' }),
    tool('1', { action: 'read', exploration: 'read', target: '/home/ich/shop/src/a.ts', output }),
    tool('2', { action: 'read', exploration: 'search', target: 'export' }),
    tool('3', { action: 'command', target: 'npm test', output }),
    text('Fertig.')
  )
  expect(entries).toEqual([
    { kind: 'message', role: 'assistant', text: 'Ich lese.' },
    call('Lesen', 'src/a.ts'),
    call('Suche', 'export'),
    call('Befehl', 'npm test'),
    { kind: 'message', role: 'assistant', text: 'Fertig.' }
  ])
  expect(JSON.stringify(entries)).not.toContain('Geheime')
})

it('zeigt jede Datei eines Aufrufs, nach dessen Ende nur den bestätigten Stand', () => {
  const file = (target: string, status: string) => tool('1', { action: 'file', target, status })
  const running = [file('./a.ts', 'running'), file('b.ts', 'running')]
  expect(shown(...running)).toEqual([call('Datei', './a.ts'), call('Datei', 'b.ts')])
  expect(shown(...running, file('a.ts', 'completed'), file('b.ts', 'completed'))).toEqual([
    call('Datei', 'a.ts'),
    call('Datei', 'b.ts')
  ])
})

it('maskiert, kürzt und nennt keinen vollen Pfad', () => {
  const [command, long, file] = shown(
    tool('1', { action: 'command', target: '/opt/x/run.sh API_KEY=geheim123 "/home/ich/Kunde X/a.ts" src/b.ts' }),
    tool('2', { action: 'command', target: 'x'.repeat(5000) }),
    tool('3', { action: 'file', target: '/home/ich/Kunde X/a.ts' })
  )
  expect(command).toEqual(call('Befehl', '…/run.sh API_KEY=••• "…/a.ts" src/b.ts'))
  expect(long).toMatchObject({ target: 'x'.repeat(199) + '…' })
  expect(file).toEqual(call('Datei', '…/a.ts'))
})

it('nennt ein anderes Werkzeug beim Namen und nie den Text einer Frage', () => {
  expect(
    shown(
      tool('1', { action: 'other', target: 'mcp__minimap__board' }),
      tool('2', { action: 'other', target: 'Relativ oder absolut?' }),
      tool('3', { action: 'other' })
    )
  ).toEqual([call('mcp__minimap__board'), call('Werkzeug'), call('Werkzeug')])
})

afterEach(() => useLanguage('de'))
it('liest frühere Aufträge nicht neu, den laufenden und nach einem Wechsel der Sprache alle schon', () => {
  const read = () => chatHistory({ entry } as unknown as Parameters<typeof chatHistory>[0], catalogueTexts('de'))
  const [first, second] = [[text('Eins'), tool('1', { action: 'file', target: 'a.ts' })], [text('Zw')]]
  const history = [first, second].map((events) => ({ prompt: 'Los', events }))
  const entry = { cwd: '/home/ich/shop', conversation: { history } }
  const before = read()
  second!.push(text('ei'))
  const after = read()
  expect(after.at(-1)).toMatchObject({ text: 'Zwei' })
  expect(after[1]).toBe(before[1])
  useLanguage('en')
  expect(read()[2]).toMatchObject({ name: 'File' })
})

it('nennt zu einer Nachricht die Zahl ihrer Bilder und die Namen ihrer Dateien', () => {
  const references = [
    { kind: 'attachment', name: 'bild-1.png' },
    { kind: 'attachment', name: 'notiz.txt' }
  ]
  const entry = { cwd: '/shop', conversation: { history: [{ prompt: 'Los', events: [], references }] } }
  expect(chatHistory({ entry }, catalogueTexts('de'))).toEqual([
    { kind: 'message', role: 'user', text: 'Los', images: 1, files: ['notiz.txt'] }
  ])
})

it('nennt den Grund, wenn Minimap einen Aufruf selbst ablehnt', () => {
  const file = { action: 'file', target: '.claude/settings.json', provenance: 'proposal' }
  const note = 'von Minimap abgelehnt: geschützter Ordner'
  expect(
    shown(tool('1', { ...file, status: 'running' }), tool('1', { ...file, status: 'declined', refusal: 'protected' }))
  ).toEqual([{ ...call('Datei', '.claude/settings.json'), note }])
})

// remote-control/235
it('findet den Aufruf, auf dessen Freigabe der Chat wartet, auch wenn Minimap selbst fragt', () => {
  const events = [
    tool('1', { action: 'command', target: 'npm test', status: 'running' }),
    tool('2', { action: 'other', target: 'chat_subscribe', status: 'running' }),
    tool('3', { action: 'command', target: 'ls', status: 'running' })
  ]
  const item = { entry: { cwd: '/home/ich/shop', conversation: { history: [{ prompt: 'Los', events }] } } }
  const texts = catalogueTexts('de')
  const asked = (kind: string, actionId: string) =>
    waitingCall(item as unknown as Parameters<typeof waitingCall>[0], { kind, actionId }, texts)
  const history = chatHistory(item as unknown as Parameters<typeof chatHistory>[0], texts)
  expect(asked('command', '1')).toEqual([call('Befehl', 'npm test')])
  expect(history.indexOf(asked('command', '1')[0]!)).toBe(1)
  expect(asked('events', 'eigene')).toEqual([call('chat_subscribe')])
  expect(asked('command', 'unbekannt')).toEqual([])
})

// remote-control/310
it('nennt je Nachricht ihre Zeit und lässt sie weg, wo niemand sie festhielt', () => {
  const said = (sequence: number, value: string) => ({ ...text(value), sequence })
  const events = [
    said(2, 'Ich '),
    said(3, 'lese.'),
    { ...tool('1', { action: 'file', target: 'a.ts' }), sequence: 4 },
    { kind: 'steered', text: 'Auch b', sequence: 5 },
    said(6, 'Gut.')
  ]
  const read = (turn: object) =>
    chatHistory(
      { entry: { cwd: '/', conversation: { history: [{ prompt: 'Los', events, ...turn }] } } } as unknown as Parameters<
        typeof chatHistory
      >[0],
      catalogueTexts('de')
    ).flatMap((entry) => (entry.kind === 'message' ? [[entry.text, entry.at]] : []))
  expect(read({ submittedAt: 10, observed: { 2: 20, 4: 40, 5: 50, 6: 60 } })).toEqual([
    ['Los', 10],
    ['Ich lese.', 20],
    ['Auch b', 50],
    ['Gut.', 60]
  ])
  // Kennt nur ein späteres Stück seine Zeit, steht keine da.
  expect(read({ observed: { 3: 30 } }).map(([, at]) => at)).toEqual([undefined, undefined, undefined, undefined])
})
