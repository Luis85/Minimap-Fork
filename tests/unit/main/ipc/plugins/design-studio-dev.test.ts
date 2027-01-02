/** Die Route des Dev-Browsers (agent-driven-interactions/61): Antwort des Fensters und Einstieg des Nutzers. */
import { createAssignmentChanges } from '@src/main/studio'
import { createStudioReads } from '@src/main/ipc/plugins/design-studio/read-streams'
import { routeStudio } from '@src/main/ipc/plugins/design-studio/studio'
import { studio } from '@src/shared/contract/studio'
import { codex, U } from '@tests/support/agent-api-example'
import { createAgentApiGate } from '@src/main/agent-api'
import { createConnectionScopes } from '@src/main/page/connection-scope'
import { studioCallOperations } from '@src/shared/plugins/design-studio/operations'
import { testStudioCalls } from '@tests/fakes/studio-calls'
import { jsonStudio } from '@src/main/adapters/app-data/studio-profile'
import { memoryAppData } from '@tests/fakes/app-data'
import { memoryFiles } from '@tests/fakes/memory-files'
import { onTestFinished, describe, expect, it, vi } from 'vitest'
import { routeStudioDev } from '@src/main/ipc/plugins/design-studio/studio-dev'
import type { EnvironmentFiles } from '@src/main/ports/environment-files'
import type { WindowConnection as Page } from '@src/main/ports/connection'
import type { AbsolutePath } from '@src/shared/brands'
import { studioDev } from '@src/shared/contract/studio-dev'
import { fakePage } from '@tests/fakes/connection'
import { sid } from '@tests/fakes/session-id'
import { routeHarness } from '@tests/support/route-harness'

const env = '/projekt' as AbsolutePath
const session = sid('aaaaaaaa-1111-4111-8111-111111111111')
const target = { prototypeId: 'pr-01m9fht620fjwa6c2v', source: { kind: 'file' as const, path: 'docs/a.html' } }

function setUp(environment: AbsolutePath | undefined) {
  const shown = vi.fn()
  const sessionsOf = vi.fn(async (root: AbsolutePath) =>
    root === env ? [{ id: session, cwd: env, lastActivity: 0, archived: false, worktree: '/arbeit' }] : []
  )
  const studioProfile = jsonStudio(memoryAppData().appData)
  studioProfile.assignments.assign(env, target.prototypeId, session)
  const project = memoryFiles({
    ['.minimap/studio/prototypes/' + target.prototypeId + '.json']: JSON.stringify({
      schema_version: 1,
      id: target.prototypeId,
      name: 'Demo',
      created_at: '2026-12-10T08:41:12Z',
      source: target.source
    })
  })
  const other = memoryFiles({})
  const files: EnvironmentFiles = {
    ...project,
    readText: (root, entry, options) => (root === env ? project : other).readText(root, entry, options)
  }
  const adopt = vi.fn(async () => ({ reason: 'changed' as const }))
  const scopes = createConnectionScopes(vi.fn())
  const reads = createStudioReads()
  onTestFinished(() => {
    reads.dispose()
    scopes.dispose()
  })
  const { scopeOf } = scopes
  const handlers = testStudioCalls({ files, studioProfile, sessionsOf, scopeOf })
  const allow = () => ({ ok: true, level: 'see' }) as const
  const gate = createAgentApiGate({
    operations: studioCallOperations,
    handlers,
    access: { check: allow, peek: allow }
  })
  const parts = {
    gate: gate.forWindow,
    scopeOf,
    registry: { environmentOf: () => (environment ? { path: environment, name: environment } : null) }
  }
  const harness = routeHarness<Page>((router) => {
    routeStudioDev(router, () => ({ devViews: { shown }, checks: { adopt } }), parts)
    routeStudio(router, {
      ...parts,
      reads,
      files,
      studioProfile,
      sessionsOf,
      assignmentChanges: createAssignmentChanges(),
      log: { error: vi.fn() }
    })
  })
  return { harness, shown, sessionsOf, adopt, gate }
}

describe('Route studio-dev (agent-driven-interactions/61)', () => {
  it('das Ziel gilt nur in der Umgebung des Fensters und nennt, ob der Agent das Werkzeug hat', async () => {
    const page = fakePage(1)
    const open = setUp(env)
    expect(await open.harness.call(studioDev.target, { session }, page)).toEqual({
      ...target,
      via: { kind: 'file', reason: 'not-studio-started' }
    })
    expect(open.sessionsOf).toHaveBeenCalledWith(env)
    const none = setUp(undefined)
    expect(await none.harness.call(studioDev.target, { session }, page)).toEqual({ reason: 'no-environment' })
    expect(none.sessionsOf).not.toHaveBeenCalled()
  })

  it('liefert dem Fenster und dem externen Aufrufer dasselbe Ziel und dieselbe Quelle nur in ihrer Umgebung', async () => {
    const page = fakePage(1)
    const { harness, gate } = setUp(env)
    const id = target.prototypeId
    const dev = await harness.call(studioDev.target, { session }, page)
    const source = await harness.call(studio.resolveSource, { id }, page)
    expect(dev).toEqual({ ...target, via: { kind: 'file', reason: 'not-studio-started' } })
    expect(source).toEqual({ ...target.source, root: '/arbeit', where: 'session' })
    const caller = { ...codex, environment: env }
    const devCall = { operation: 'design-studio.dev-target', input: { session } }
    const sourceCall = { operation: 'design-studio.resolve-source', input: { id } }
    expect(await gate.answer({ ...devCall, caller })).toMatchObject({ ok: true, value: dev })
    expect(await gate.answer({ ...sourceCall, caller })).toMatchObject({ ok: true, value: source })
    const other = setUp(U).harness
    const noTarget = await other.call(studioDev.target, { session }, page)
    const noSource = await other.call(studio.resolveSource, { id }, page)
    expect(noTarget).toEqual({ reason: 'no-prototype' })
    expect(noSource).toEqual({ reason: 'gone' })
    expect(await gate.answer({ ...devCall, caller: codex })).toMatchObject({ ok: true, value: noTarget })
    expect(await gate.answer({ ...sourceCall, caller: codex })).toMatchObject({ ok: true, value: noSource })
  })

  it('gibt die Antwort des Fensters mit dem Absender weiter; eine fremde Ansicht-Kennung wird abgewiesen', async () => {
    const page = fakePage(2)
    const { harness, shown } = setUp(env)
    await harness.call(studioDev.shown, { view: 'dv-3', outcome: 'draft-open' }, page)
    expect(shown).toHaveBeenCalledWith(page, 'dv-3', 'draft-open')
    await expect(harness.call(studioDev.shown, { view: 'http://x', outcome: 'shown' }, page)).rejects.toThrow()
    expect(shown).toHaveBeenCalledOnce()
  })

  it('Übernehmen gilt dem Fenster des Absenders und liefert den Grund des Hauptprozesses (agent-driven-interactions/63)', async () => {
    const page = fakePage(1)
    const open = setUp(env)
    const input = { prototypeId: target.prototypeId, version: 2 }
    expect(await open.harness.call(studioDev.adopt, input, page)).toEqual({ reason: 'changed' })
    expect(open.adopt).toHaveBeenCalledWith(page, target.prototypeId, 2)
  })
})
