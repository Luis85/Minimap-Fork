import { expect, it, vi } from 'vitest'
import { createSessionRegister } from '@src/main/sessions'
import { createSessionOwnership } from '@src/main/providers'
import { jsonProfile } from '@src/main/adapters/app-data/profile'
import { createAppData } from '@src/main/adapters/app-data'
import { logoutWork } from '@src/main/app/logout-work'
import { coreHeld } from '@src/main/quit'
import { absolutePath } from '@src/shared/brands'
import { sid } from '@tests/fakes/session-id'
import { terminalsFor, window, log as tlog, platform, disposeTerminals } from '../terminal/terminals.testutil'
import { testTerminals } from '@tests/fakes/terminal-registry'
import { createConnectionScopes } from '@src/main/page/connection-scope'
import { fakePtyPort } from '../../../fakes/pty'
import { mkdtempSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
const root = absolutePath('/a')
const log = { error: vi.fn(), info: vi.fn(), warn: vi.fn() }
const dir = () => mkdtempSync(join(tmpdir(), 'p06-'))
const open = (d: string) => createSessionRegister(jsonProfile(createAppData((n) => join(d, n), log as never), log as never, 'posix').sessionRegister, log)
const json = (d: string) => JSON.parse(readFileSync(join(d, 'session-register.json'), 'utf8'))
const tick = () => new Promise((r) => setTimeout(r, 5))
const row = { id: sid('s'), cwd: root, status: 'free' as const, lastActivity: 1, archived: false }

it('unbekannter Status bleibt unbekannt, nicht beendet', () => {
  const b = open(dir())
  b.project(root, { ...row, status: 'ended' })
  expect(b.project(root, { ...row, status: undefined }).status).toBeUndefined()
})
it('zwei Prozesse auf einem Profil', async () => {
  const d = dir()
  const a = open(d), b = open(d)
  a.project(root, { ...row, id: sid('app') }); await tick()
  b.project(root, { ...row, id: sid('autopilot') }); await tick()
  expect(json(d).byEnvironment['/a'].map((r: { id: string }) => r.id).sort()).toEqual(['app', 'autopilot'])
})
it('unklar bleibt auch, wenn der Anbieter das Ende meldet', async () => {
  const d = dir()
  const a = open(d)
  a.terminal({ terminalId: 'terminal-1', environment: root, cwd: '/a', handle: sid('g'), provider: 'gemini', kind: 'terminal', owner: 'w' }).live()
  await tick()
  const b = open(d)
  b.project(root, { ...row, id: sid('g'), status: 'ended' })
  console.log('gemini', JSON.stringify(b.get(sid('g'))))
  expect(createSessionOwnership(b).reserve(sid('g'), 'probe')).toBeDefined()
})
it('Fenster hängt nach dem Neustart an, bevor die erste Liste da ist', async () => {
  const d = dir()
  const a = open(d)
  a.project(root, { ...row, status: 'running' }); await tick()
  const { port } = fakePtyPort()
  const run = (book: ReturnType<typeof open>) => {
    const scopes = createConnectionScopes(vi.fn())
    const t = testTerminals({ attachSession: () => platform.claudeTerminal(['attach', 'x']), pty: port, log: tlog, scopeOf: scopes.scopeOf, ownership: createSessionOwnership(book) } as never)
    return t.attachSession(sid('s'), { cols: 80, rows: 24 }, window(), { lookUp: async () => 'x' as never, check: async () => ({ id: sid('s'), attachId: 'x' }) as never })
  }
  expect(await run(open(d))).toEqual({ ok: true, attached: true })
})
it('Abmelden: claude antwortet nicht, nichts sonst offen', async () => {
  const missing = vi.fn(async () => false)
  const s = { ...row, status: undefined }
  const held = coreHeld({
    sessions: { openWindowSessions: async () => [s], statusKnown: () => false, unlistedAccounts: () => [], asksStatus: () => true,
      statusGaps: () => ({ unanswered: new Set(['claude']), open: new Set(['claude']), unreadable: new Set(), causes: new Map([['claude', 'sessions-unknown']]) }) },
    claude: { chosen: () => false, missing }, claudeOn: () => true,
    terminals: { anyStopping: () => false, isDirectTerminal: () => false, shellPrograms: async () => [] },
    nativeSessions: { runningCount: () => 0, outstanding: () => false, flushHistory: () => false },
    contributions: { running: () => 0 }, environmentOpen: () => true, unsaved: async () => false, hasOpenWindow: () => false, log
  } as never)
  console.log('frisch', await held.by(), 'claude fehlt gesucht:', missing.mock.calls.length)
  const held2 = coreHeld({ ...( {} as object), sessions: { openWindowSessions: async () => [s], statusKnown: () => false, unlistedAccounts: () => [], asksStatus: () => true, statusGaps: () => ({ unanswered: new Set(['claude']), open: new Set(['claude']), unreadable: new Set(), causes: new Map() }) }, claude: { chosen: () => false, missing }, claudeOn: () => true, terminals: { anyStopping: () => false, isDirectTerminal: () => false, shellPrograms: async () => [] }, nativeSessions: { runningCount: () => 0, outstanding: () => false, flushHistory: () => false }, contributions: { running: () => 0 }, environmentOpen: () => true, unsaved: async () => false, hasOpenWindow: () => false, log } as never)
  const work = logoutWork(held2, open(dir()), () => 'x')
  await tick()
  const reason = work.reason()
  work.dispose()
  expect(reason).toBe('not-checked')
})
