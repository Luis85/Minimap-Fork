import { expect, it, vi } from 'vitest'
import { createSessionRegister } from '@src/main/sessions'
import { createSessionEvents } from '@src/main/sessions/session-events'
import { createSessionOwnership } from '@src/main/providers'
import { jsonProfile } from '@src/main/adapters/app-data/profile'
import { createAppData } from '@src/main/adapters/app-data'
import { jsonFolderData } from '@src/main/adapters/app-data/folder-data'
import { absolutePath } from '@src/shared/brands'
import { fakeNativeFolders } from '@tests/fakes/native-folders'
import { fakeNativeProvider } from '@tests/fakes/native-agent-provider'
import { nativeAppData, testSessions } from '@tests/fakes/native-app-data'
import { sid } from '@tests/fakes/session-id'
import { mkdtempSync, writeFileSync, readFileSync, existsSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
const root = absolutePath('/a')
const log = { error: vi.fn(), info: vi.fn(), warn: vi.fn() }
const dir = () => mkdtempSync(join(tmpdir(), 'p06-'))
const profileIn = (d: string) => {
  const data = createAppData((n) => join(d, n), log as never)
  return { data, profile: jsonProfile(data, log as never, 'posix') }
}
const json = (d: string, f: string) => JSON.parse(readFileSync(join(d, f), 'utf8'))
const tick = () => new Promise((r) => setTimeout(r, 5))

for (const send of [false, true])
  it('nativ: normales Ende, Neustart, weiterschreiben; gesendet=' + send, async () => {
    const d = dir()
    const hist = nativeAppData()
    const run = () => {
      const book = createSessionRegister(profileIn(d).profile.sessionRegister, log)
      const ownership = createSessionOwnership(book)
      const ev = createSessionEvents({ sessionRegister: book, sink: undefined, environments: () => [] } as never)
      const reg = testSessions(hist, fakeNativeProvider('complete'), fakeNativeFolders(), undefined, undefined, ownership, [], { sessionRegister: book, sessions: ev })
      return { book, reg }
    }
    const a = run()
    const opened = await a.reg.open(root)
    if ('reason' in opened) throw Error(opened.reason)
    const id = opened.value.snapshot.sessionId
    a.reg.overview.list?.(root as never)
    const draft = { commandId: 'one', sessionId: id, prompt: 'T', references: [], options: { profile: 'read-only' as const, effort: null, model: 'm' } }
    const f = a.reg.find(root, id)
    if ('reason' in f) throw Error()
    if (send) console.log('start1', JSON.stringify(await f.value.start(draft)).slice(0, 80), f.value.snapshot.phase)
    await tick()
    await a.reg.shutdown()
    a.reg.dispose()
    a.book.shutdown()
    a.book.dispose()
    console.log('gespeichert', JSON.stringify(Object.values(json(d, 'session-register.json').byEnvironment)[0]))
    const b = run()
    console.log('nach Neustart', b.book.get(id)?.lifecycle)
    const g = b.reg.find(root, id)
    if ('reason' in g) throw Error()
    const r = await g.value.resume()
    console.log('resume', 'reason' in r ? r : 'ok')
    expect(r).toHaveProperty('value')
    if (send) console.log('start2', 'reason' in (await g.value.start({ ...draft, commandId: 'two' })), g.value.snapshot.phase)
    await b.reg.shutdown(); b.reg.dispose(); b.book.shutdown(); b.book.dispose()
    const c = run()
    console.log('dritter Lauf', JSON.stringify(c.book.get(id)))
    console.log('Zeile', JSON.stringify(c.reg.overview))
    const h = c.reg.find(root, id)
    if ('reason' in h) throw Error()
    expect(await h.value.resume()).toHaveProperty('value')
  })

it('kaputtes Register: Kann noch jemand schreiben?', () => {
  const d = dir()
  writeFileSync(join(d, 'session-register.json'), '{ halb')
  const { profile } = profileIn(d)
  const book = createSessionRegister(profile.sessionRegister, log)
  expect(createSessionOwnership(book).reserve(sid('neu'), 'probe')).toBeDefined()
})
it('eine alte kaputte Datei: die anderen vier Ablagen', () => {
  const d = dir()
  writeFileSync(join(d, 'epic-sessions.json'), '{ halb')
  writeFileSync(join(d, 'started-from.json'), '{"version":1,"k":"p"}')
  writeFileSync(join(d, 'automatic-sessions.json'), '{"version":1,"ids":["k"]}')
  writeFileSync(join(d, 'direct-aliases.json'), '{"version":1,"l":{"instanceId":"codex","conversation":"r"}}')
  writeFileSync(join(d, 'session-accounts.json'), '{"version":1,"l":"claude:8d5f3b8e-6a3c-4f43-9d0b-0f6f8f5a1c11"}')
  const { profile } = profileIn(d)
  const got = { paare: profile.origins.startedFrom.pairs(), auto: [...profile.origins.automatic.ids()], b: profile.bindings.load(), k: profile.bindings.accounts.load(), neu: profile.bindings.insert(sid('x'), { instanceId: 'codex', conversation: sid('y') }) }
  console.log('kaputt', JSON.stringify(got))
  expect(got.paare).toEqual({ k: 'p' })
})
it('Vorversion öffnet das Profil wieder und schreibt, danach die neue', () => {
  const d = dir()
  writeFileSync(join(d, 'started-from.json'), '{"version":1,"k":"p"}')
  profileIn(d).profile.origins.startedFrom.add({ neu1: sid('p1') })
  console.log('Vorversion sieht', json(d, 'started-from.json'))
  const alt = json(d, 'started-from.json')
  writeFileSync(join(d, 'started-from.json'), JSON.stringify({ ...alt, alt2: 'p2' }))
  expect(profileIn(d).profile.origins.startedFrom.pairs()).toEqual({ k: 'p', neu1: 'p1', alt2: 'p2' })
})
it('entfernte Umgebung kommt nicht zurück', async () => {
  const d = dir()
  const { data, profile } = profileIn(d)
  const book = createSessionRegister(profile.sessionRegister, log)
  const mk = (p: string) => book.start({ kind: 'terminal', holder: 'external', provider: 'claude', place: { environment: absolutePath(p), cwd: absolutePath(p) } })
  mk('/box'); mk('/b'); await tick()
  const folders = jsonFolderData(data, (...p: string[]) => absolutePath(join(d, ...p)), log as never, 'posix')
  const forget = await folders.plan([absolutePath('/box')])
  expect(await forget()).toEqual({ failed: [] })
  expect(Object.keys(json(d, 'session-register.json').byEnvironment)).toEqual(['/b'])
  mk('/b'); await tick()
  expect(Object.keys(json(d, 'session-register.json').byEnvironment)).toEqual(['/b'])
})
it('Neustart: gelistete Claude-Session ohne Status (gestoppt, gescheitert, eben erst idle)', async () => {
  const d = dir()
  const row = { id: sid('s'), cwd: root, status: 'free' as const, lastActivity: 1, archived: false }
  const a = createSessionRegister(profileIn(d).profile.sessionRegister, log)
  a.project(root, row); await tick()
  const b = createSessionRegister(profileIn(d).profile.sessionRegister, log)
  expect.soft(createSessionOwnership(b).reserve(sid('s'), 'probe'), 'vor der ersten Liste').toBeDefined()
  b.project(root, { ...row, status: undefined })
  expect.soft(createSessionOwnership(b).reserve(sid('s'), 'probe'), 'ohne Status').toBeDefined()
  const c = createSessionRegister(profileIn(d).profile.sessionRegister, log)
  c.project(absolutePath('/a/unter'), row)
  expect.soft(createSessionOwnership(c).reserve(sid('s'), 'probe'), 'andere Umgebung').toBeDefined()
})
it('Größe', async () => {
  const d = dir()
  const b = createSessionRegister(profileIn(d).profile.sessionRegister, log)
  const rows = Array.from({ length: 3000 }, (_, i) => ({ id: sid('0b9d6c1e-aaaa-4bbb-8ccc-' + i), title: 'Eine Session mit Titel ' + i, cwd: root, status: 'ended' as const, lastActivity: 1, archived: false }))
  let t = performance.now(); for (const r of rows) b.project(root, r); console.log('erste Liste ms', performance.now() - t)
  t = performance.now(); b.shutdown(); console.log('schreiben ms', performance.now() - t, readFileSync(join(d, 'session-register.json')).length)
  t = performance.now(); for (const r of rows) b.project(root, r); console.log('zweite Liste ms', performance.now() - t)
  t = performance.now(); createSessionRegister(profileIn(d).profile.sessionRegister, log); console.log('laden ms', performance.now() - t)
  console.log('Einträge', b.snapshot().records.length)
})
