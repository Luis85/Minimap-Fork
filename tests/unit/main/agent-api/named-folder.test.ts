/**
 * Ein ausdrücklich genannter Ordner (`--folder`, REL-143) an der lokalen Tür: Gehört das Token nicht dazu, ist die Antwort
 * `outside-scope`, bevor das Tor etwas fragt. Der bloße Arbeitsordner (`folder` ohne `folderNamed`) zählt nicht.
 */
import { expect, it, vi } from 'vitest'
import { belongsToCaller, createAgentDoor } from '@src/main/agent-api'
import type { HeldCaller } from '@src/shared/agent-api/caller'
import { doorRequest } from '@src/shared/agent-api/door-frames'
import { absolutePath } from '@src/shared/brands'
import type { PathPlatform } from '@src/shared/path-containment'
import { codex, ownAgent } from '@tests/support/agent-api-example'

const canonical = async (path: string): Promise<string | undefined> => path

/** Fragt die Tür als `caller` in `environment`; ergibt den Grund oder `ok` und ob das Tor gefragt wurde. */
async function asked(
  request: { folder?: string; folderNamed?: boolean },
  over: {
    caller?: HeldCaller
    platform?: PathPlatform
    roots?: string[]
    linked?: string[]
    projects?: string[]
    canonical?: typeof canonical
  } = {}
) {
  const { caller = codex, platform = 'posix', roots = [] } = over
  const folders = {
    canonical: over.canonical ?? canonical,
    platform,
    rootsOf: () => roots,
    linkedFolders: async () => over.linked ?? [],
    isProject: async (path: string) => over.projects?.includes(path) ?? false
  }
  const answer = vi.fn(async () => ({ ok: true as const, value: {} }))
  const gate = {
    answer,
    available: () => [],
    onAvailableChange: () => ({ dispose() {} }),
    instructions: () => undefined
  }
  const door = createAgentDoor({
    gate,
    callerOf: () => caller,
    belongs: (folder, who) => belongsToCaller(folder, who, folders)
  })
  const reply = await door(doorRequest({ operation: 'demo.echo', input: {}, tokens: {}, ...request }))
  const reason = 'reason' in reply ? reply.reason : 'ok'
  expect(answer).toHaveBeenCalledTimes(reason === 'ok' ? 1 : 0)
  return reason
}

const at = (path: string, caller: HeldCaller = codex): HeldCaller => ({ ...caller, environment: absolutePath(path) })
const named = (folder: string) => ({ folder, folderNamed: true })

it.each([
  ['posix', '/p/app', '/p/app/', 'ok'],
  ['posix', '/p/app', '/p/app/src/tief', 'ok'],
  ['posix', '/p/app', '/p/App', 'outside-scope'],
  ['posix', '/p/app', '/p/app2', 'outside-scope'],
  ['posix', '/p/app', '/p', 'outside-scope'],
  ['posix', '/p/app', '/p/app/../b', 'outside-scope'],
  ['win32', 'C:\\P\\App', 'c:/p/app/src', 'ok'],
  ['win32', 'C:\\P\\App', '\\\\?\\C:\\P\\App', 'ok'],
  ['win32', 'C:\\P\\App', 'D:\\P\\App', 'outside-scope']
] as const)('%s: Token für %s, genannt %s → %s', async (platform, environment, folder, expected) => {
  expect(await asked(named(folder), { caller: at(environment), platform })).toBe(expected)
})

it('ein Worktree neben der Umgebung und ein Verweis darauf gehören dazu, ein fehlender Ordner nie', async () => {
  const caller = at('/p/app')
  expect(await asked(named('/p/app-wt/src'), { caller, roots: ['/p/app-wt'] })).toBe('ok')
  expect(await asked(named('/p/app-wt'), { caller })).toBe('outside-scope')
  const links = async (path: string) => (path === '/verweis' ? '/p/app' : path === '/fehlt' ? undefined : path)
  expect(await asked(named('/verweis'), { caller, canonical: links })).toBe('ok')
  expect(await asked(named('/fehlt'), { caller, canonical: links })).toBe('outside-scope')
  const broken = () => Promise.reject(new Error('kaputt'))
  expect(await asked(named('/p/app'), { caller, canonical: broken })).toBe('outside-scope')
})

it('ohne --folder zählt der Arbeitsordner nicht, auch ein fremder und bei stdio-MCP', async () => {
  for (const caller of [codex, ownAgent]) {
    expect(await asked({ folder: '/ganz/woanders' }, { caller })).toBe('ok')
    expect(await asked({}, { caller })).toBe('ok')
    expect(await asked({ folderNamed: true }, { caller })).toBe('outside-scope')
  }
})

it('ein eigener Lauf darf seinen Arbeitsordner nennen, auch in einem Worktree, den Minimap noch nicht kennt', async () => {
  const run = { provider: 'claude', workdir: absolutePath('/wt/neu'), runId: 'lauf' } as const
  const caller = { ...at('/p/app', ownAgent), run } as HeldCaller
  expect(await asked(named('/wt/neu/src'), { caller })).toBe('ok')
  expect(await asked(named('/wt/anders'), { caller })).toBe('outside-scope')
})

it('ohne Prüfung im Zusammenbau lehnt die Tür jeden genannten Ordner ab', async () => {
  const gate = {
    answer: async () => ({ ok: true as const, value: {} }),
    available: () => [],
    onAvailableChange: () => ({ dispose() {} }),
    instructions: () => undefined
  }
  const door = createAgentDoor({ gate, callerOf: () => codex })
  const frame = doorRequest({ operation: 'demo.echo', input: {}, tokens: {}, ...named(codex.environment) })
  expect(await door(frame)).toMatchObject({ reason: 'outside-scope' })
})

it('Zufallsfälle: Es geht genau dann weiter, wenn der Ordner unter der Umgebung liegt', async () => {
  let seed = 143
  const next = (below: number) => (seed = (seed * 48_271) % 2_147_483_647) % below
  const parts = ['a', 'b', '..', '.', 'A']
  for (let round = 0; round < 300; round++) {
    const names = (count: number) => Array.from({ length: count }, () => parts[next(parts.length)]!)
    const environment = new URL(`file:///${['a', 'b'].slice(0, 1 + next(2)).join('/')}`).pathname
    const folder = `/${names(1 + next(5)).join('/')}`
    const flat = new URL(`file://${folder}`).pathname.replace(/\/$/, '')
    const inside = flat === environment || flat.startsWith(`${environment}/`)
    const caller = at(environment)
    expect(await asked(named(folder), { caller }), `${environment} ${folder}`).toBe(inside ? 'ok' : 'outside-scope')
  }
})

it('ein Worktree gilt gleich, ob ein Fenster ihn beobachtet oder nur Git ihn nennt, auch in Zufallsfällen (RT1)', async () => {
  const caller = at('/p/app')
  let seed = 7
  const next = (below: number) => (seed = (seed * 48_271) % 2_147_483_647) % below
  const parts = ['p', 'app', 'app.worktrees', 'x', 'x2', '..']
  const seen = { ok: 0, 'outside-scope': 0 }
  for (let round = 0; round < 300; round++) {
    const rest = Array.from({ length: next(5) }, () => parts[next(parts.length)]!).join('/')
    const folder = ['/p/app.worktrees', '/p/app', ''][next(3)]! + `/${rest}`
    const roots = [`/p/app.worktrees/${['x', 'x2'][next(2)]!}`]
    const withWindow = await asked(named(folder), { caller, roots })
    expect(await asked(named(folder), { caller, linked: roots }), folder).toBe(withWindow)
    seen[withWindow as keyof typeof seen]++
  }
  expect(Math.min(seen.ok, seen['outside-scope'])).toBeGreaterThan(20)
})

it.each([
  ['posix', '/p/app', '/p/app/innen', '/p/app/innen/src/tief', 'outside-scope'],
  ['posix', '/p/app', '/p/app/innen', '/p/app/innen', 'outside-scope'],
  ['posix', '/p/app', '/p/app/innen', '/p/app/innen2', 'ok'],
  ['posix', '/p/app', '/p/app', '/p/app/src', 'ok'],
  ['posix', '/p/app', '/p', '/p/app/src', 'ok'],
  ['win32', 'C:\\P\\App', 'C:\\P\\App\\innen', 'C:\\P\\App\\innen\\src', 'outside-scope'],
  ['win32', 'C:\\P\\App', 'C:\\P\\App', 'c:\\p\\app\\src', 'ok']
] as const)(
  '%s: Token für %s, eigenes Projekt %s, genannt %s → %s (REL-143)',
  async (platform, root, own, folder, expected) => {
    expect(await asked(named(folder), { caller: at(root), platform, projects: [own] })).toBe(expected)
  }
)

it('Zufallsfälle: Zwischen dem Ordner und dem nächsten Ordner des Aufrufers liegt nie ein eigenes Projekt (REL-143)', async () => {
  let seed = 99
  const next = (below: number) => (seed = (seed * 48_271) % 2_147_483_647) % below
  const path = (most: number) => ['/u', ...Array.from({ length: next(most) }, () => 'ab'[next(2)]!)].join('/')
  const under = (folder: string, root: string) => folder === root || folder.startsWith(`${root}/`)
  const seen = { ok: 0, 'outside-scope': 0 }
  for (let round = 0; round < 500; round++) {
    const [folder, projects, linked] = [path(6), [path(5), path(5)], [path(4)]]
    // Erst die bekannten Ordner, dann die aus Git: Es reicht einer, von dem aus kein Projekt dazwischen liegt.
    const free = ['/u', ...linked].some(
      (root) => under(folder, root) && !projects.some((own) => own !== root && under(own, root) && under(folder, own))
    )
    const got = await asked(named(folder), { caller: at('/u'), linked, projects })
    expect(got, JSON.stringify({ folder, projects, linked })).toBe(free ? 'ok' : 'outside-scope')
    seen[got as keyof typeof seen]++
  }
  expect(Math.min(seen.ok, seen['outside-scope'])).toBeGreaterThan(50)
})
