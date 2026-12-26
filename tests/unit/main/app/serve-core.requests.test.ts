/**
 * Die Rückfrage zur Stufe (agenten-zugriff/46) durch die ganze Kette: ein Aufruf an der Tür, das Register, die Leitung
 * zwischen Kern und CLI in beide Richtungen, die Frage am Terminal und die Karte im Fenster. Ersetzt sind nur der
 * Prozess, die Pipe der Tür und die Tasten.
 */
import { platform } from '@src/main/adapters/platform'
import { EventEmitter } from 'node:events'
import { cpSync, mkdtempSync, realpathSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it, onTestFinished, vi } from 'vitest'
import { environmentFiles } from '@src/main/adapters/node-files/text-files'
import { runMinimapCli } from '@src/main/app/minimap-cli'
import { serveCore } from '@src/main/app/serve-core'
import type { CoreEnd } from '@src/main/ports/core-launcher'
import type { WindowAccess } from '@src/shared/agent-api/access-overview'
import { accessAnswerLine } from '@src/shared/agent-api/core-events'
import { AGENT_API_VERSION } from '@src/shared/agent-api/define-operation'
import { memoryAgentDoor } from '@tests/fakes/agent-door'
import { memoryClientTokenFile } from '@tests/fakes/client-tokens'
import { fakePage } from '@tests/fakes/connection'
import { memoryJournal } from '@tests/fakes/event-journal'
import { memoryGrantJournalFile } from '@tests/fakes/grant-journal'
import { fakeTerminalInput } from '@tests/fakes/terminal-input'
import { deferred } from '@tests/support/deferred'
import { fakeShell, parts, run, settle, started, useComposeFolder } from './compose-fakes'

useComposeFolder()

/** Verlangt „Steuern“. */
const TICKET = { feature: 'terminal', title: 'Neu', type: 'task', description: 'Etwas.' }
const WRITE = ['board', 'create-ticket', ...Object.entries(TICKET).flatMap(([name, value]) => [`--${name}`, value])]

/** Kern und CLI, verbunden wie über die Pipes. `interactive: false`: die Eingabe der CLI ist kein Terminal. */
async function serving({ interactive = true, language = 'de' } = {}) {
  run.project = realpathSync.native(mkdtempSync(join(tmpdir(), 'minimap-rueckfrage-')))
  const { project } = run
  onTestFinished(() => rmSync(project, { recursive: true, force: true }))
  cpSync(join(process.cwd(), 'fixtures/workflow-tracker/tracker'), join(project, '.scratch'), { recursive: true })
  const page = fakePage(1)
  started.pages = [page]
  const door = memoryAgentDoor()
  const journal = memoryJournal()
  const grants = memoryGrantJournalFile()
  const keyboard = fakeTerminalInput()
  const wire: string[] = []
  const said: string[] = []
  const ended = deferred<CoreEnd>()
  let toCore = (_line: string): void => {}
  const shell = fakeShell()
  const cli = (argv: string[], token?: string) =>
    runMinimapCli({
      argv,
      env: { MINIMAP_LANGUAGE: language, ...(token && { MINIMAP_CLIENT_TOKEN: token }) },
      cwd: project,
      locale: 'de',
      interactive: true,
      door: door.client,
      serve: {
        linuxRoot: false,
        launcher: {
          async launch(onLine) {
            const app = serveCore(
              {
                ...parts(platform.id),
                agentDoorHost: () => door.host,
                clientTokenFile: () => memoryClientTokenFile(),
                eventJournal: () => journal,
                grantJournalFile: () => grants,
                canonicalPath: async (path) => realpathSync.native(path),
                files: environmentFiles
              },
              shell.shell,
              {
                onLine: (listener) => void (toCore = listener),
                onEnd: () => {},
                onSignal: () => {},
                say(line) {
                  wire.push(line)
                  onLine(line)
                }
              }
            )
            onTestFinished(() => app.dispose())
            return {
              send(line) {
                wire.push(line)
                toCore(line)
              },
              kill: () => {},
              ended: ended.promise
            }
          }
        },
        door: door.client,
        signals: new EventEmitter(),
        say: { out: (text) => void said.push(text), error: (text) => void said.push(text) },
        input: interactive ? keyboard.input : undefined
      }
    })
  const serve = cli(['serve'])
  onTestFinished(async () => {
    ended.resolve({ code: 0, errors: '' })
    await serve
  })
  await vi.waitFor(() => expect(said).toContain(language === 'de' ? 'Kern bereit\n' : 'Core ready\n'))
  said.length = 0
  const create = async (name: string) =>
    String((await cli(['token', 'create', '--folder', '.', '--name', name])).stdout).trim()
  const call = async (token: string, argv = WRITE) => {
    const { stdout } = await cli([...argv, '--json'], token)
    await settle()
    const reply = JSON.parse(String(stdout)) as { ok: boolean; reason?: string }
    return reply.reason ?? 'ok'
  }
  /** Die Karte im Fenster dieses Ordners: was sie zeigt, und ihre Antwort. */
  const card = () => {
    const last = page.send.mock.calls.findLast(([name]) => name === 'agent-access.changed')?.[1]
    return (last as WindowAccess | undefined)?.requests ?? []
  }
  const window = async (channel: 'grant' | 'decline' | 'set-pre-grant', input: object) => {
    const answer = await shell.invoke(`agent-access.${channel}`, page, input)
    await settle()
    return answer
  }
  return {
    ...{ cli, call, create, door, journal, grants, keyboard, wire, said, window, card },
    toCore: (line: string) => toCore(line),
    text: () => said.join('')
  }
}

const question = (level = 'Steuern') =>
  expect.stringMatching(
    new RegExp(
      `^\\nZugriff erteilen\\?\\n {2}Client: Skript\\n {2}Kennung: \\S+\\n {2}Ordner: .+\\n {2}Stufe: ${level}\\n`
    )
  )
const PROMPT = 'Erteilen mit: 15m, 1h, kern (bis der Kern endet). Ablehnen mit: nein\n'

it('zeigt Halter, Ordner, Stufe und Fristen, und erst das Wort des Menschen erteilt', async () => {
  const { call, create, said, text, keyboard, wire, card } = await serving()
  const token = await create('Skript')
  expect(await call(token)).toBe('access-pending')
  expect(said).toEqual([question()])
  expect(text()).toContain(`  Ordner: ${run.project}\n`)
  expect(text().endsWith(PROMPT)).toBe(true)
  expect(card()).toHaveLength(1)
  for (const wrong of ['', ' ', 'ja', 'j', 'y', '15', '15 m', '2h', 'app', 'control', 'no', '1']) {
    keyboard.type(wrong)
    expect(said.at(-1)).toBe(`Nichts erteilt. ${PROMPT}`)
  }
  expect(await call(token)).toBe('access-pending')
  keyboard.type(' 15M ')
  expect(said.at(-1)).toBe('Zugriff erteilt\n')
  expect(keyboard.reads()).toBe(false)
  expect(card()).toEqual([])
  expect(await call(token)).toBe('ok')
  expect(wire.join('')).not.toContain(token)
})

it('fragt auf Englisch mit englischen Antworten', async () => {
  const { call, create, text, keyboard } = await serving({ language: 'en' })
  const token = await create('Skript')
  await call(token)
  expect(text()).toContain('\nGrant access?\n  Client: Skript\n')
  expect(text()).toContain('  Level: Control\nGrant with: 15m, 1h, core (until the core ends). Decline with: no\n')
  keyboard.type('core')
  expect(text().endsWith('Access granted\n')).toBe(true)
  expect(await call(token)).toBe('ok')
})

it('ablehnen wirkt wie auf der Karte: Der nächste Aufruf bekommt no-access und fragt nicht neu', async () => {
  const { call, create, said, keyboard, journal } = await serving()
  const token = await create('Skript')
  await call(token)
  keyboard.type('nein')
  expect(said.at(-1)).toBe('Zugriff abgelehnt\n')
  const before = said.length
  expect(await call(token)).toBe('no-access')
  expect(said).toHaveLength(before)
  expect(journal.events.at(-1)).toMatchObject({ name: 'access.ended', payload: { ending: 'declined' } })
})

it('hundert Aufrufe ergeben eine Frage, und mehrere Aufrufer kommen der Reihe nach', async () => {
  const { call, create, said, text, keyboard } = await serving()
  const [first, second] = [await create('Erstes'), await create('Zweites')]
  await call(first)
  for (let at = 0; at < 100; at++) await call(at % 2 ? first : second)
  expect(said).toHaveLength(1)
  expect(text()).toContain('Client: Erstes')
  keyboard.type('nein')
  await settle()
  expect(said).toHaveLength(3)
  expect(said[2]).toContain('Client: Zweites')
  keyboard.type('1h')
  expect(await call(first)).toBe('no-access')
  expect(await call(second)).toBe('ok')
})

it('antwortet das Fenster zuerst, schließt sich die Frage am Terminal von selbst', async () => {
  const { call, create, said, keyboard, window, card } = await serving()
  const token = await create('Skript')
  await call(token)
  const [{ holder }] = card() as [WindowAccess['requests'][number]]
  expect(await window('grant', { holder, level: 'control', duration: '15m' })).toEqual({ ok: true })
  expect(said.slice(1)).toEqual(['Anfrage nicht mehr offen\n'])
  expect(keyboard.reads()).toBe(false)
  expect(await call(token)).toBe('ok')
})

it('antwortet das Terminal zuerst, ist die Karte weg und ihre Antwort läuft ins Leere', async () => {
  const { call, create, keyboard, window, card } = await serving()
  const token = await create('Skript')
  await call(token)
  const [{ holder }] = card() as [WindowAccess['requests'][number]]
  keyboard.type('nein')
  expect(card()).toEqual([])
  expect(await window('grant', { holder, level: 'control', duration: 'app' })).toEqual({ reason: 'no-request' })
  expect(await call(token)).toBe('no-access')
})

it('eine Antwort auf eine Anfrage, die nicht mehr offen ist, erteilt nichts, auch wenn eine neue steht', async () => {
  const { call, cli, create, said, wire, toCore, window, card } = await serving()
  const [token, other] = [await create('Skript'), await create('Anderes')]
  await call(token)
  const [{ holder }] = card() as [WindowAccess['requests'][number]]
  await window('decline', { holder })
  await call(other)
  toCore(accessAnswerLine({ request: 1, answer: 'app' }))
  expect(JSON.parse(wire.at(-1) ?? '')).toEqual({ event: 'access-answered', request: 1, outcome: 'gone' })
  expect(await call(token)).toBe('no-access')
  expect(await call(other)).toBe('access-pending')
  await cli(['token', 'revoke', '--name', 'Anderes'])
  toCore(accessAnswerLine({ request: 2, answer: 'app' }))
  expect(JSON.parse(wire.at(-1) ?? '')).toMatchObject({ outcome: 'gone' })
  expect(said.at(-1)).toBe('Anfrage nicht mehr offen\n')
})

it('ohne interaktives Terminal kommt keine Frage, und die Anfrage bleibt offen, auch für das Fenster', async () => {
  const { call, create, said, keyboard, window, card } = await serving({ interactive: false })
  const token = await create('Skript')
  expect(await call(token)).toBe('access-pending')
  expect(said).toEqual([])
  expect(keyboard.reads()).toBe(false)
  expect(await call(token)).toBe('access-pending')
  const [{ holder }] = card() as [WindowAccess['requests'][number]]
  await window('grant', { holder, level: 'control', duration: '15m' })
  expect(await call(token)).toBe('ok')
})

it('ein zweiter Client an der Tür kann nicht antworten: Jeder Rahmen wird abgewiesen, die Anfrage bleibt offen', async () => {
  const { call, create, door, wire, said, keyboard } = await serving()
  const token = await create('Skript')
  await call(token)
  const asked = JSON.parse(wire.find((line) => line.includes('access-asked')) ?? '') as { holder: { id: string } }
  const access = { request: 1, answer: 'app' }
  const version = { apiVersion: AGENT_API_VERSION }
  const tokens = { client: token }
  const frames = [
    JSON.parse(accessAnswerLine({ request: 1, answer: 'app' })) as object,
    { ...version, access },
    { ...version, access, tokens },
    { ...version, id: 1, access },
    { ...version, 'access-answered': access },
    { ...version, stop: {}, access },
    { ...version, token: { grant: { client: asked.holder.id, level: 'control' } }, access },
    { ...version, token: { grant: { client: asked.holder.id, level: 'control' } } },
    { ...version, token: { grant: { client: asked.holder.id } } },
    { ...version, operation: 'access.answer', input: access, tokens },
    { ...version, operation: 'board.create-ticket', input: TICKET, access, tokens }
  ]
  const before = wire.length
  for (const frame of frames) {
    const asked = await door.client.ask(frame)
    expect(asked, JSON.stringify(frame)).toMatchObject({ reply: { ok: false } })
  }
  expect(wire).toHaveLength(before)
  expect(said).toHaveLength(1)
  expect(await call(token)).toBe('access-pending')
  // Nur die Leitung der CLI antwortet.
  keyboard.type('15m')
  expect(await call(token)).toBe('ok')
})

it.each([
  'access',
  '{"access":{"request":1}}',
  '{"access":{"request":"1","answer":"app"}}',
  '{"access":{"request":1,"answer":"control"}}',
  '{"access":{"request":1,"answer":"app","level":"control"}}',
  '{"access":{"request":1,"answer":"app"},"stop":true}',
  `{"access":{"request":1,"answer":"app"}}${' '.repeat(300)}`
])('eine fremde Zeile an den Kern ändert nichts: %j', async (line) => {
  const { call, create, wire, toCore } = await serving()
  const token = await create('Skript')
  await call(token)
  const before = wire.length
  toCore(line)
  expect(wire).toHaveLength(before)
  expect(await call(token)).toBe('access-pending')
})

/** Nur die Zeilen über Stufen, ohne Nummer, Zeit, Halter und Ordner. */
const levelLines = ({ entries }: ReturnType<typeof memoryGrantJournalFile>) =>
  entries.flatMap(({ seq: _seq, at: _at, ...fact }) => {
    if (!('level' in fact)) return []
    const { holder: _holder, environment: _environment, ...line } = fact
    return [line]
  })

it('Erteilen und Ablehnen stehen mit dem Weg „terminal“ im Journal der Erteilungen (agenten-zugriff/45)', async () => {
  const { call, create, grants, keyboard } = await serving()
  await call(await create('Eins'))
  keyboard.type('15m')
  await call(await create('Zwei'))
  keyboard.type('nein')
  const granted = { level: 'see', term: 'app', way: 'cli-create', kind: 'granted' }
  expect(levelLines(grants)).toEqual([
    granted,
    { kind: 'raised', level: 'control', before: 'see', term: '15m', way: 'terminal' },
    granted,
    { kind: 'declined', level: 'control', way: 'terminal' }
  ])
  expect(grants.entries.at(-1)).toMatchObject({ environment: run.project })
})

it.each([
  ['de', 'Nichts erteilt, Journal der Erteilungen nicht beschreibbar\n', '15m', 'Zugriff erteilt\n'],
  ['en', 'Nothing granted, journal of access grants cannot be written\n', '15m', 'Access granted\n']
])('ohne Zeile im Journal erteilt auch das Terminal nichts, und die Frage steht wieder da (%s)', async (...row) => {
  const [language, refused, word, granted] = row
  const { call, create, said, keyboard, grants, wire, card } = await serving({ language })
  const token = await create('Skript')
  await call(token)
  const [asked] = said
  grants.failWrites = true
  keyboard.type(word)
  await settle()
  expect(JSON.parse(wire.at(-1) ?? '')).toEqual({ event: 'access-answered', request: 1, outcome: 'not-recorded' })
  expect(said.slice(1)).toEqual([refused, asked])
  expect(card()).toHaveLength(1)
  expect(await call(token)).toBe('access-pending')
  grants.failWrites = false
  keyboard.type(word)
  expect(said.at(-1)).toBe(granted)
  expect(await call(token)).toBe('ok')
})

it('nach einer gescheiterten Erteilung schließt das Fenster die Frage am Terminal wie sonst', async () => {
  const { call, create, said, keyboard, grants, window, card } = await serving()
  const token = await create('Skript')
  await call(token)
  grants.failWrites = true
  keyboard.type('kern')
  await settle()
  grants.failWrites = false
  const [{ holder }] = card() as [WindowAccess['requests'][number]]
  expect(await window('grant', { holder, level: 'control', duration: '15m' })).toEqual({ ok: true })
  expect(said.at(-1)).toBe('Anfrage nicht mehr offen\n')
  expect(keyboard.reads()).toBe(false)
  expect(await call(token)).toBe('ok')
})

it('steht der Zugriff in den Einstellungen auf „Aus“, erteilt das Terminal nichts; ablehnen geht (E262)', async () => {
  const { call, create, said, keyboard, grants, window, card } = await serving()
  const token = await create('Skript')
  await call(token)
  const [{ holder }] = card() as [WindowAccess['requests'][number]]
  await window('set-pre-grant', { holder, level: 'off' })
  const before = levelLines(grants).length
  keyboard.type('kern')
  await settle()
  expect(said.slice(1)).toEqual(['Zugriff steht in den Einstellungen auf „Aus“, nichts geändert\n', said[0]])
  expect(levelLines(grants)).toHaveLength(before)
  expect(await call(token)).toBe('access-pending')
  keyboard.type('nein')
  expect(said.at(-1)).toBe('Zugriff abgelehnt\n')
  expect(await call(token)).toBe('no-access')
})
