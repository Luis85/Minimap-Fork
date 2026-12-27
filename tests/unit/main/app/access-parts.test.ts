import { readFileSync } from 'node:fs'
import { memoryFiles } from '@tests/fakes/memory-files'
import * as v from 'valibot'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createGrantJournal } from '@src/main/agent-api'
import { composeAccess } from '@src/main/app/access-parts'
import { routeAgentAccess } from '@src/main/ipc/routes/agent-access'
import { APP_FILES, type AppData } from '@src/main/ports/app-data'
import type { WindowConnection as Page } from '@src/main/ports/connection'
import type { PreGrantedAccess } from '@src/main/agent-api'
import { agentIdSchema, clientIdSchema, holderKey, type AccessHolder, type Caller } from '@src/shared/agent-api/caller'
import { absolutePath } from '@src/shared/brands'
import { agentAccess } from '@src/shared/contract/agent-access'
import type { SettingKey } from '@src/shared/settings'
import { memoryGrantJournalFile } from '@tests/fakes/grant-journal'
import { recordingEvents } from '@tests/fakes/event-sink'
import { fakePage } from '@tests/fakes/connection'
import { accessGate } from '@tests/support/access-gate'
import { routeHarness } from '@tests/support/route-harness'
import { settingsProfile } from '@tests/unit/main/settings/settings-profile.testutil'

const U = absolutePath('/u')
const V = absolutePath('/v')
const clientId = v.parse(clientIdSchema, 'codex-1')
const client: AccessHolder = { kind: 'client', clientId }
const codex: Caller = { kind: 'external', client: clientId, connection: 'cli', environment: U }
const inU = fakePage(1)
const inV = fakePage(2)
const start = fakePage(3)

let stored: PreGrantedAccess = {}

function setup(platform: 'linux' | 'win32' = 'linux') {
  const listeners = new Set<(key: SettingKey) => void>()
  const settings = {
    get: () => stored,
    setAtGate: (_key: 'agentApiAccess', value: PreGrantedAccess) => {
      stored = value
      for (const listener of listeners) listener('agentApiAccess')
    },
    onSet: (listener: (key: SettingKey) => void) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    }
  }
  const profile = readFileSync('fixtures/agents/project/profile.md', 'utf8')
  const files = memoryFiles({
    '.minimap/agents/reviewer.md': readFileSync('fixtures/agents/project/reviewer.md', 'utf8'),
    '.minimap/agents/helper/profile.md': profile,
    '.minimap/agents/minimap/profile.md': profile.replace('id: helper', 'id: minimap'),
    '.minimap/agents/twice.md': profile.replace('id: helper', 'id: twice'),
    '.minimap/agents/twice/profile.md': profile.replace('id: helper', 'id: twice'),
    '.minimap/agents/Kein Profil.md': 'kein Profil',
    '.minimap/agents/notizen.txt': 'Notizen'
  })
  const paths = new Map<string, string>([
    [inU.id, U],
    [inV.id, V]
  ])
  const registry = {
    pages: () => [inU, inV, start],
    environmentOf: (page: { id: string }) => {
      const path = paths.get(page.id)
      return path ? ({ path: absolutePath(path) } as never) : null
    }
  }
  const own = <R>(resource: R) => resource
  const { access, agentAccess: parts } = composeAccess({
    events: recordingEvents('test', () => 1),
    platform,
    settings: settings as never,
    files,
    registry,
    own
  })
  const granting = { grant: parts.window.grant, preGrant: access.preGrant }
  const operations = accessGate({ granting }, registry)
  const route = routeHarness<Page>((router) => routeAgentAccess(router, parts, operations))
  return { access, route }
}

beforeEach(() => {
  stored = {}
  vi.clearAllMocks()
})

it('Liste, Erteilen höchstens bis zur erbetenen Stufe und Ereignis nur an Fenster der Umgebung', async () => {
  const { access, route } = setup()
  access.check({ caller: codex, required: 'see', environment: U, pageIncluded: true })
  const listed = await route.call(agentAccess.list, undefined, inU)
  expect(listed.requests).toEqual([{ holder: client, name: 'codex-1', level: 'see', since: expect.any(Number) }])
  expect(inU.send).toHaveBeenCalledWith(agentAccess.changed.channel, listed)
  expect(inV.send).toHaveBeenCalledWith(agentAccess.changed.channel, { grants: [], requests: [] })
  expect(start.send).not.toHaveBeenCalled()

  expect(await route.call(agentAccess.grant, { holder: client, level: 'control', duration: '1h' }, inU)).toEqual({
    reason: 'above-request'
  })
  expect(await route.call(agentAccess.grant, { holder: client, level: 'see', duration: '1h' }, inV)).toEqual({
    reason: 'no-request'
  })
  expect(await route.call(agentAccess.grant, { holder: client, level: 'see', duration: '1h' }, start)).toEqual({
    reason: 'no-environment'
  })
  expect(await route.call(agentAccess.grant, { holder: client, level: 'view', duration: '1h' }, inU)).toEqual({
    ok: true
  })
  const [grant] = (await route.call(agentAccess.list, undefined, inU)).grants
  expect(grant).toMatchObject({ name: 'codex-1', level: 'view', until: 'app', preGranted: false })
})

it('Ablehnen, Beenden und Alle beenden gelten nur in der Umgebung des Fensters', async () => {
  const { access, route } = setup()
  access.check({ caller: codex, required: 'see', environment: U, pageIncluded: true })
  await route.call(agentAccess.decline, { holder: client }, inV)
  expect((await route.call(agentAccess.list, undefined, inU)).requests).toHaveLength(1)
  await route.call(agentAccess.decline, { holder: client }, inU)
  expect((await route.call(agentAccess.list, undefined, inU)).requests).toEqual([])

  access.grant(client, U, 'see')
  access.grant(client, V, 'see')
  await route.call(agentAccess.revoke, { holder: client }, inU)
  expect((await route.call(agentAccess.list, undefined, inU)).grants).toEqual([])
  await route.call(agentAccess.revokeAll, undefined, inV)
  expect((await route.call(agentAccess.list, undefined, inV)).grants).toEqual([])
  expect(await route.call(agentAccess.list, undefined, start)).toEqual({ grants: [], requests: [] })
})

it('ein abgelehnter Client bleibt in „Vorab erteilt“ und gilt nach dem Erteilen dort wieder', async () => {
  const { access, route } = setup()
  access.check({ caller: codex, required: 'see', environment: U, pageIncluded: true })
  await route.call(agentAccess.decline, { holder: client }, inU)
  expect(access.check({ caller: codex, required: 'see', environment: U, pageIncluded: true })).toEqual({
    reason: 'no-access',
    askable: false
  })
  expect(await route.call(agentAccess.preGrants, undefined, inU)).toContainEqual({
    holder: client,
    name: 'codex-1',
    level: 'off'
  })
  await route.call(agentAccess.setPreGrant, { holder: client, level: 'see' }, inU)
  expect(access.check({ caller: codex, required: 'see', environment: U, pageIncluded: true })).toEqual({
    ok: true,
    level: 'see'
  })
})

it('Vorab erteilt: nur gewöhnliche Sessions und bekannte Clients, Schreiben in die Einstellung, Beenden nimmt sie heraus', async () => {
  stored = { '/u/': { 'client:codex-1': 'see' }, '/v': { 'client:gemini': 'view' } }
  const { route, access } = setup()
  expect(access.preGrant({ kind: 'agent', agentId: v.parse(agentIdSchema, 'reviewer') }, U, 'control')).toEqual({
    reason: 'not-saved'
  })
  expect(await route.call(agentAccess.preGrants, undefined, inU)).toEqual([
    { holder: { kind: 'agent', agentId: v.parse(agentIdSchema, 'minimap') }, name: 'minimap', level: 'view' },
    { holder: client, name: 'codex-1', level: 'see' }
  ])
  await route.call(
    agentAccess.setPreGrant,
    { holder: { kind: 'agent', agentId: v.parse(agentIdSchema, 'minimap') }, level: 'control' },
    inU
  )
  expect(stored['/u/']).toEqual({ 'client:codex-1': 'see', 'agent:minimap': 'control' })
  expect(inU.send).toHaveBeenCalled()
  await route.call(agentAccess.revoke, { holder: client }, inU)
  expect(stored['/u/']).toEqual({ 'agent:minimap': 'control' })
  await route.call(agentAccess.revokeAll, undefined, inU)
  // Der Ordner bleibt leer stehen: Ohne Eintrag erbte er wieder, wenn er ein Worktree ist (app-rahmen/133).
  expect(stored).toEqual({ '/u/': {}, '/v': { 'client:gemini': 'view' } })
  expect(await route.call(agentAccess.preGrants, undefined, start)).toEqual([])
})

it('ein Ordner, für den es keine Pfadregel gibt, behält beim Erteilen, was andere dort haben', () => {
  const folder = 'C:\\p\\foo.'
  stored = { [folder]: { 'client:a': 'see', 'client:b': 'control' } }
  const { access } = setup('win32')
  access.preGrant(client, folder as typeof U, 'see')
  expect(stored).toEqual({ [folder]: { 'client:a': 'see', 'client:b': 'control', 'client:codex-1': 'see' } })
})

it('steht ein Ordner zweimal in der Einstellung, zählt am Terminal wie überall die höhere Stufe, auch gegen „Aus“', () => {
  stored = { '/u': { 'client:codex-1': 'off' }, '/u/': { 'client:codex-1': 'see' } }
  const { access } = setup()
  expect(access.grantBlockedBy(client, U, 'control')).toBeUndefined()
  stored = { '/u': { 'client:codex-1': 'off' }, '/u/': { 'client:codex-1': 'off' } }
  expect(access.grantBlockedBy(client, U, 'control')).toBe('access-off')
})

describe('Ein Worktree erbt den Zugriff seines Hauptordners (app-rahmen/133, E324)', () => {
  const W = absolutePath('/w')
  const other: AccessHolder = { kind: 'client', clientId: v.parse(clientIdSchema, 'anderer') }
  const levels = (access: ReturnType<typeof composeAccess>['access'], environment = W) =>
    Object.fromEntries(access.overview(environment).grants.map(({ holder, level }) => [holderKey(holder), level]))

  function inherited(main: PreGrantedAccess[string], own?: PreGrantedAccess[string]) {
    const profile = settingsProfile({
      worktrees: {
        linkOf: (path) => (path === W ? { kind: 'worktree', folder: W, counterpart: U } : { kind: 'own' }),
        worktreesOf: (path) => (path === U ? [W] : []),
        realPath: (path) => path
      }
    })
    profile.write('settings.json', { agentApiAccess: { [U]: main, ...(own && { [W]: own }) } })
    return { profile, ...composed(profile) }
  }

  /** Ein Start der App mit ihrem Register. */
  function composed(profile: ReturnType<typeof settingsProfile>, change?: (data: AppData) => AppData) {
    const settings = profile.start(change)
    const file = memoryGrantJournalFile()
    const { access, forgetClient } = composeAccess({
      events: recordingEvents('test', () => 1),
      platform: 'linux',
      settings,
      files: memoryFiles({}),
      registry: { pages: () => [], environmentOf: () => null },
      own: (resource) => resource,
      journal: createGrantJournal({ file, now: () => 1, platform: 'posix', log: { error: vi.fn() } })
    })
    const environmentsIn = () => new Set(file.entries.flatMap((one) => ('environment' in one ? [one.environment] : [])))
    return { access, settings, environmentsIn, forgetClient }
  }

  it('ohne eigenen Eintrag; Journal und Einstellung führen nur den Hauptordner', () => {
    const { access, settings, environmentsIn } = inherited({ 'client:codex-1': 'see' })
    expect(levels(access)).toEqual({ 'client:codex-1': 'see' })
    expect(Object.keys(settings.get('agentApiAccess'))).toEqual([U])
    expect([...environmentsIn()]).toEqual([U])
  })

  it('die erste Wahl dort behält die übrigen Halter; „Beenden“ nimmt nur den einen und lässt den Hauptordner stehen', () => {
    const { access, settings } = inherited({ 'client:codex-1': 'see', 'client:anderer': 'control' })
    access.revoke(client, W, 'window-list')
    expect(levels(access)).toEqual({ 'client:anderer': 'control' })
    expect(settings.get('agentApiAccess')).toEqual({
      [U]: { 'client:codex-1': 'see', 'client:anderer': 'control' },
      [W]: { 'client:anderer': 'control' }
    })
    access.preGrant(client, W, 'view', 'settings')
    expect(levels(access)).toEqual({ 'client:anderer': 'control', 'client:codex-1': 'view' })
  })

  it.each([
    ['„Beenden“', (access: ReturnType<typeof composed>['access']) => access.revoke(client, W, 'window-list')],
    ['„Alle beenden“', (access: ReturnType<typeof composed>['access']) => access.revokeAllIn(W, 'window-list')]
  ])('%s beim einzigen Halter gilt auch nach dem Neustart, und der Hauptordner bleibt', (_case, end) => {
    const { access, profile } = inherited({ 'client:codex-1': 'control' })
    end(access)
    expect(levels(access)).toEqual({})
    const next = composed(profile)
    expect(levels(next.access)).toEqual({})
    expect(next.settings.get('agentApiAccess')).toEqual({ [U]: { 'client:codex-1': 'control' }, [W]: {} })
    expect(levels(next.access, U)).toEqual({ 'client:codex-1': 'control' })
  })

  it('„Alle beenden“ bei mehreren Haltern lässt nach dem Neustart keinen übrig', () => {
    const { access, profile } = inherited({ 'client:codex-1': 'control', 'client:anderer': 'see' })
    access.revokeAllIn(W, 'window-list')
    expect(levels(composed(profile).access)).toEqual({})
  })

  it.each([
    ['„Beenden“', (one: ReturnType<typeof composed>) => one.access.revoke(client, W, 'window-list')],
    ['ein widerrufenes Token', (one: ReturnType<typeof composed>) => one.forgetClient(clientId)]
  ])('lässt sich %s nicht speichern, erbt der Worktree darum nicht, was er nie hatte', (_case, end) => {
    const { profile } = inherited({ 'client:anderer': 'control' }, { 'client:codex-1': 'see' })
    const full = (data: AppData): AppData => ({
      ...data,
      update: (file, ...rest) =>
        file === APP_FILES.folderSettings ? { ok: false, reason: 'io' } : data.update(file, ...rest)
    })
    const one = composed(profile, full)
    expect(levels(one.access)).toEqual({ 'client:codex-1': 'see' })
    end(one)
    expect(levels(one.access)).toEqual({})
  })

  it.each([
    ['ein Speichern scheiterte in diesem Lauf', true],
    ['noch keines', false]
  ])('folder-settings.json war beim Start gesperrt, %s: Eine Stufe verdrängt keinen anderen Halter', (_case, fails) => {
    const levelsBefore = { 'client:anderer': 'off', 'client:gemini': 'see' } as const
    const { profile } = inherited(levelsBefore)
    const lock = { isBusy: true }
    const { access, settings } = composed(profile, (data) => ({
      ...data,
      read: (file) =>
        lock.isBusy && file === APP_FILES.folderSettings ? { ok: false, reason: 'io' } : data.read(file),
      update: (file, ...rest) =>
        lock.isBusy && file === APP_FILES.folderSettings ? { ok: false, reason: 'io' } : data.update(file, ...rest)
    }))
    if (fails) expect(access.preGrant(client, U, 'control', 'settings')).toEqual({ reason: 'not-saved' })
    expect(levels(access, U)).toEqual({})
    lock.isBusy = false
    expect(access.preGrant(client, U, 'see', 'settings')).toEqual({ ok: true })
    const expected = { [U]: { ...levelsBefore, 'client:codex-1': 'see' } }
    for (const one of [settings, profile.start()]) expect(one.get('agentApiAccess')).toEqual(expected)
    expect(levels(access, U)).toEqual({ 'client:gemini': 'see', 'client:codex-1': 'see' })
  })

  it('eine Stufe, die sich nicht speichern ließ, hebt auch später kein „Aus“ auf, das niemand las', () => {
    const { profile } = inherited({ 'client:codex-1': 'off' })
    const lock = { isBusy: true }
    const busy = (file: string) => lock.isBusy && file === APP_FILES.folderSettings
    const { access, settings } = composed(profile, (data) => ({
      ...data,
      read: (file) => (busy(file) ? { ok: false, reason: 'io' } : data.read(file)),
      update: (file, ...rest) => (busy(file) ? { ok: false, reason: 'io' } : data.update(file, ...rest))
    }))
    expect(access.preGrant(client, U, 'control', 'settings')).toEqual({ reason: 'not-saved' })
    lock.isBusy = false
    expect(settings.get('agentApiAccess')).toEqual({ [U]: { 'client:codex-1': 'off' } })
    void settings.shutdown()
    expect(levels(access, U)).toEqual({})
    expect(profile.start().get('agentApiAccess')).toEqual({ [U]: { 'client:codex-1': 'off' } })
  })

  it('ein „Beenden“, das sich nicht speichern ließ, holt Minimap nach', () => {
    const { profile } = inherited({ 'client:codex-1': 'control', 'client:anderer': 'see' })
    let isFull = true
    const { access, settings } = composed(profile, (data) => ({
      ...data,
      update: (file, ...rest) =>
        isFull && file === APP_FILES.folderSettings ? { ok: false, reason: 'io' } : data.update(file, ...rest)
    }))
    access.revoke(client, U, 'window-list')
    expect(levels(access, U)).toEqual({ 'client:anderer': 'see' })
    isFull = false
    void settings.shutdown()
    expect(levels(access, U)).toEqual({ 'client:anderer': 'see' })
    expect(profile.start().get('agentApiAccess')).toEqual({ [U]: { 'client:anderer': 'see' } })
  })

  it('ein „Aus“ im Hauptordner lockert der Worktree nicht', () => {
    const { access } = inherited({ 'client:codex-1': 'off' })
    expect(access.preGrant(client, W, 'control', 'settings')).toEqual({ ok: true })
    expect(levels(access)).toEqual({})
  })

  it('ein widerrufenes Token fällt überall weg, ohne dass der Worktree dafür einen eigenen Eintrag bekommt', () => {
    const { access, settings, forgetClient } = inherited({ 'client:codex-1': 'see', 'client:anderer': 'see' })
    forgetClient(clientId)
    access.endAllOf(client)
    expect(levels(access)).toEqual({ [holderKey(other)]: 'see' })
    expect(Object.keys(settings.get('agentApiAccess'))).toEqual([U])
  })
})
