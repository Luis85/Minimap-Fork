import { cp, mkdir, mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { environmentFiles } from '@src/main/adapters/node-files/text-files'
import { routeStudioDesignSystems } from '@src/main/ipc/routes/studio-design-systems'
import { DESIGN_SYSTEMS_RULE } from '@src/main/studio/design-systems-watch'
import { createConnectionScopes } from '@src/main/page/connection-scope'
import { APP_FILES } from '@src/main/ports/app-data'
import { ruleKeeps } from '@src/main/ports/file-watcher'
import type { WindowConnection as Page } from '@src/main/ports/connection'
import { absolutePath, type AbsolutePath } from '@src/shared/brands'
import { studioDesignSystems } from '@src/shared/contract/studio-design-systems'
import { designSystemPrototype } from '@src/shared/studio/design-system-link'
import type { DesignSystemsSnapshot } from '@src/shared/studio/design-systems-model'
import { prototypeText } from '@src/shared/studio/prototype-file'
import type { Session, SessionStatus } from '@src/shared/session'
import { memoryAppData } from '@tests/fakes/app-data'
import { fakeFileWatcher, type FakeFileWatcher } from '@tests/fakes/file-watcher'
import { fakePage } from '@tests/fakes/connection'
import { sid } from '@tests/fakes/session-id'
import { routeHarness } from '@tests/support/route-harness'

const fixtures = join(__dirname, '../../../../../fixtures/design-systems')
const settled = { timeout: 4_000, interval: 20 }
const valid = 'ds-01m9ka00000000000a'
const second = 'ds-01m9ka00000000000b'
const folder = join('.minimap', 'studio', 'design-systems')

describe('Route der Designsysteme (design-systems/03)', () => {
  let directory: string
  let env: AbsolutePath
  let watcher: FakeFileWatcher
  const page = fakePage(1)

  /** Was `claude agents` über die Sessions sagt. */
  let listed: Record<string, SessionStatus> = {}

  /** Die Zuordnung Prototyp → Session in den App-Daten und die Sessions der Umgebung. */
  function setUp(assigned: Record<string, string> = {}, sessions: Session[] = []) {
    const scopes = createConnectionScopes(vi.fn())
    const { appData } = memoryAppData({ [APP_FILES.studio]: { [env]: assigned } })
    return routeHarness<Page>((router) =>
      routeStudioDesignSystems(router, {
        files: environmentFiles,
        watcher,
        appData,
        registry: { environmentOf: () => ({ path: env }) as never },
        scopeOf: scopes.scopeOf,
        log: { error: vi.fn() },
        sessionsOf: async () => sessions,
        sessions: {
          listedNow: async (id) => (listed[id] ? { status: listed[id] } : undefined),
          listedAfresh: async (id) => (listed[id] ? { status: listed[id] } : undefined)
        },
        terminals: { isChanging: () => false },
        dialog: { chooseFile: vi.fn(async () => null) },
        pollMs: 10
      })
    )
  }

  /** Legt die Datei des Designsystems unter `prototypes/` an (D9). */
  async function putRecord(prototype: string, designSystem: string): Promise<void> {
    const fields = { id: prototype, name: 'Marke', createdAt: '2026-12-18T09:00:00Z' }
    const text = prototypeText(designSystemPrototype(fields, designSystem))!
    await mkdir(join(env, '.minimap', 'studio', 'prototypes'), { recursive: true })
    await writeFile(join(env, '.minimap', 'studio', 'prototypes', `${prototype}.json`), text)
  }

  const snapshots = (): DesignSystemsSnapshot[] =>
    page.send.mock.calls
      .filter(([channel]) => channel === studioDesignSystems.snapshot.channel)
      .map(([, value]) => value as DesignSystemsSnapshot)
  const last = () => snapshots().at(-1)
  const tokensOf = (id: string) => readFile(join(env, folder, id, 'tokens.css'), 'utf8')
  const designOf = (id: string) => join(env, folder, id, 'DESIGN.md')

  beforeEach(async () => {
    directory = await realpath(await mkdtemp(join(tmpdir(), 'minimap-design-systems-route-')))
    env = absolutePath(join(directory, 'projekt'))
    await cp(join(fixtures, 'valid'), env, { recursive: true })
    watcher = fakeFileWatcher()
    listed = {}
    page.send.mockClear()
  })

  afterEach(async () => {
    await rm(directory, { recursive: true, force: true })
  })

  it('meldet den Stand beim Zeigen und erzeugt die tokens.css', async () => {
    const route = setUp()
    await route.call(studioDesignSystems.show, undefined, page)
    await vi.waitFor(() => expect(last()?.systems).toHaveLength(2), settled)
    expect(last()).toMatchObject({
      default: valid,
      systems: [
        { id: valid, name: 'Kundenportal', hasPreview: true },
        { id: second, name: 'Marketing', hasPreview: false }
      ],
      unset: []
    })
    expect(await tokensOf(second)).toContain('  --ds-color-brand: #e4572e;\n')
  })

  it('erzeugt die tokens.css neu, wenn sich DESIGN.md von außen ändert; das eigene Schreiben meldet nichts Neues', async () => {
    const route = setUp()
    await route.call(studioDesignSystems.show, undefined, page)
    await vi.waitFor(() => expect(last()?.systems).toHaveLength(2), settled)
    const studio = watcher.at(join(env, '.minimap', 'studio'))!
    expect(studio.rule).toBe(DESIGN_SYSTEMS_RULE)

    await writeFile(designOf(second), '---\nname: Marketing\ncolors:\n  brand: "#00aa55"\n---\n')
    studio.touch(join('design-systems', second, 'DESIGN.md'))
    await vi.waitFor(async () => expect(await tokensOf(second)).toContain('--ds-color-brand: #00aa55;'), settled)

    const count = snapshots().length
    // Der Wächter meldet die eigene tokens.css; gelesen wird derselbe Stand, nicht gemeldet, nicht geschrieben.
    const before = await tokensOf(second)
    studio.touch(join('design-systems', second, 'tokens.css'))
    await route.call(studioDesignSystems.show, undefined, page)
    await new Promise((resolve) => setTimeout(resolve, 300))
    expect(snapshots()).toHaveLength(count)
    expect(await tokensOf(second)).toBe(before)
  })

  it('meldet „Tokens ungültig“ und lässt die letzte gute tokens.css stehen', async () => {
    const route = setUp()
    await route.call(studioDesignSystems.show, undefined, page)
    await vi.waitFor(() => expect(last()?.systems).toHaveLength(2), settled)
    const good = await tokensOf(second)
    await writeFile(designOf(second), '---\nname: Marketing\ncolors:\n  brand: "#fff; }"\n---\n')
    watcher.at(join(env, '.minimap', 'studio'))!.touch(join('design-systems', second, 'DESIGN.md'))
    await vi.waitFor(() => expect(last()?.systems[1]).toMatchObject({ invalid: 'invalid-tokens' }), settled)
    expect(await tokensOf(second)).toBe(good)
  })

  it('setzt den Standard gegen den gelesenen Stand und meldet ihn; ein alter Stand ergibt changed', async () => {
    const route = setUp()
    await route.call(studioDesignSystems.show, undefined, page)
    await vi.waitFor(() => expect(last()?.settingsVersion).toBeTruthy(), settled)
    const version = last()!.settingsVersion
    const set = await route.call(studioDesignSystems.setDefault, { id: second, version }, page)
    expect(set).toMatchObject({ ok: true })
    expect(last()?.default).toBe(second)
    expect(await route.call(studioDesignSystems.setDefault, { id: valid, version }, page)).toEqual({
      reason: 'changed'
    })
    expect(last()?.default).toBe(second)
  })

  it('beobachtet die verknüpfte DESIGN.md an ihrem Ort und die im Worktree der Session (Session aus der Datei des Designsystems, D9)', async () => {
    await rm(env, { recursive: true })
    await cp(join(fixtures, 'linked'), env, { recursive: true })
    const worktree = absolutePath(join(directory, 'wt', 'marke-neu'))
    await cp(join(fixtures, 'linked'), worktree, { recursive: true })
    const record = 'pr-01m9kc0000000000aa'
    await putRecord(record, 'ds-01m9kc00000000000a')
    const session: Session = { id: sid('s-marke'), cwd: worktree, worktree, lastActivity: 0, archived: false }
    const route = setUp({ [record]: 's-marke' }, [session])
    await route.call(studioDesignSystems.show, undefined, page)
    await vi.waitFor(() => expect(last()?.systems).toHaveLength(3), settled)
    expect(last()?.systems[0]).not.toHaveProperty('worktree')
    expect(last()?.unset).toEqual([{ path: 'DESIGN.md', name: 'Wurzel' }])

    await writeFile(join(worktree, 'brand', 'DESIGN.md'), '---\nname: Marke\ncolors:\n  brand: "#123456"\n---\n')
    watcher.at(join(worktree, 'brand', 'DESIGN.md'))!.touch()
    await vi.waitFor(() => expect(last()?.systems[0]).toMatchObject({ worktree: 'marke-neu' }), settled)
    const tokens = await tokensOf('ds-01m9kc00000000000a')
    expect(tokens).toContain('--ds-color-brand: #0b5fff;')

    await writeFile(join(env, 'brand', 'DESIGN.md'), '---\nname: Marke\ncolors:\n  brand: "#123456"\n---\n')
    watcher.at(join(env, 'brand', 'DESIGN.md'))!.touch()
    await vi.waitFor(() => expect(last()?.systems[0]).not.toHaveProperty('worktree'), settled)
    expect(await tokensOf('ds-01m9kc00000000000a')).toContain('--ds-color-brand: #123456;')
  })

  it('Token-Block: verknüpfter Prototyp mit laufender Session wartet, bei *frei* geschrieben (design-systems/08)', async () => {
    const prototype = 'pr-01m9ka0000000000pp'
    const fields = { id: prototype, name: 'Kundenliste', createdAt: '2026-12-18T09:00:00Z' }
    const linked = { ...fields, source: { kind: 'file' as const, path: 'proto/liste.html' } }
    await mkdir(join(env, '.minimap', 'studio', 'prototypes'), { recursive: true })
    await writeFile(
      join(env, '.minimap', 'studio', 'prototypes', `${prototype}.json`),
      prototypeText({ ...linked, designSystem: { id: second, guidanceHash: null } })!
    )
    await mkdir(join(env, 'proto'))
    const html = '<html>\n<head>\n<title>Liste</title>\n</head>\n<body></body>\n</html>\n'
    await writeFile(join(env, 'proto', 'liste.html'), html)
    const session: Session = { id: sid('s-liste'), cwd: env, lastActivity: 0, archived: false }
    listed = { 's-liste': 'running' }
    const route = setUp({ [prototype]: 's-liste' }, [session])
    await route.call(studioDesignSystems.show, undefined, page)
    await vi.waitFor(() => expect(last()?.tokensWaiting).toEqual([prototype]), settled)
    expect(await readFile(join(env, 'proto', 'liste.html'), 'utf8')).toBe(html)

    listed = { 's-liste': 'free' }
    await vi.waitFor(() => expect(last()?.tokensWaiting).toEqual([]), settled)
    const written = await readFile(join(env, 'proto', 'liste.html'), 'utf8')
    expect(written).toContain(`<style data-design-system="${second}">\n${await tokensOf(second)}</style>\n</head>`)
    expect(written.replace(/<style[\s\S]*<\/style>\n/u, '')).toBe(html)
  })

  it('beobachtet unter .minimap/studio nur die Dateien der Designsysteme und der Prototypen', () => {
    const keeps = (path: string) => ruleKeeps(DESIGN_SYSTEMS_RULE, path.split('/'))
    expect(keeps(`design-systems/${valid}/DESIGN.md`)).toBe(true)
    expect(keeps(`design-systems/${valid}/tokens.css`)).toBe(true)
    expect(keeps('design-systems.json')).toBe(true)
    expect(keeps('prototypes/pr-01m9ka00000000000a.json')).toBe(true)
    expect(keeps('notes/an-01m9ka00000000000a.json')).toBe(false)
    expect(keeps(`design-systems/${valid}/notizen.txt`)).toBe(false)
  })
})
