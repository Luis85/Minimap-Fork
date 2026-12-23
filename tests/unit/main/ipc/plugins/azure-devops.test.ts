/** Der Haupt-Teil von Azure DevOps (azure-devops/02) am echten Router, mit Schalter der Liste und API v1 des Kerns. */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { jsonSettings } from '@src/main/adapters/app-data/settings'
import { azureDevOpsMain } from '@src/main/ipc/plugins/azure-devops'
import { mainPlugins } from '@src/main/ipc/plugins'
import type { CoreApiClient } from '@src/main/ipc/plugins/core-context'
import { switchMainPlugins } from '@src/main/ipc/plugins/switch'
import { createTraceStore } from '@src/main/diagnostics/trace-store'
import { createConnectionScopes } from '@src/main/page/connection-scope'
import type { AzureDevOps } from '@src/main/ports/azure-devops'
import { createSettings } from '@src/main/settings'
import { absolutePath } from '@src/shared/brands'
import { azureDevOps } from '@src/shared/contract/azure-devops'
import { fakeAppData } from '@tests/fakes/app-data'
import { fakePage } from '@tests/fakes/connection'
import { memoryFiles } from '@tests/fakes/memory-files'
import { routeHarness } from '@tests/support/route-harness'
import { testGitMain } from './test-git-main'

const scopes = createConnectionScopes(vi.fn())
afterEach(() => scopes.dispose())

const nord = { organization: 'nordlicht', project: 'Nordlicht App' }
const FILE = '.minimap/azure-devops/connection.json'

/** Der Client der API v1, nur mit den Daten der Erweiterung. */
function dataClient() {
  let data: Record<string, unknown> = {}
  const extensionApi = {
    loadData: async () => ({ data: structuredClone(data) }),
    saveData: async (input: { data: Record<string, unknown> }) => {
      data = structuredClone(input.data)
      return { saved: true }
    }
  }
  const client = new Proxy({ extensionApi } as Record<string, object>, {
    get: (target, area: string) => target[area] ?? new Proxy({}, { get: () => () => () => undefined })
  })
  return { client: (() => client) as unknown as CoreApiClient, data: () => data }
}

function setUp(folder: string | undefined = '/repo') {
  const files = memoryFiles({})
  const project = vi.fn<AzureDevOps['project']>(async () => ({ value: { id: 'a1', name: 'Nordlicht App' } }))
  const log = { error: vi.fn(), info: vi.fn() }
  const settings = createSettings({ store: jsonSettings(fakeAppData()), broadcast: vi.fn(), log })
  const api = dataClient()
  const parts = {
    ports: {
      azureDevOps: { project },
      azureOrigin: async () => 'https://dev.azure.com/nordlicht/Nordlicht%20App/_git/app'
    },
    files,
    registry: { environmentOf: () => (folder ? { path: absolutePath(folder), name: 'repo' } : null) },
    scopes
  }
  const route = routeHarness((router) =>
    switchMainPlugins([azureDevOpsMain], router, parts as never, log, { settings, coreApi: api.client })
  )
  return { route, project, files, settings, log, data: api.data }
}

/** Ein Aufruf des Projekts, der erst mit dem Abbruch endet. */
const untilAborted: AzureDevOps['project'] = (_, signal) =>
  new Promise((resolve) => signal.addEventListener('abort', () => resolve({ reason: 'cancelled' })))

describe('Haupt-Teil von Azure DevOps', () => {
  it('steht in der Liste der Haupt-Teile', () => {
    expect(mainPlugins(createTraceStore().ports, testGitMain()).map(({ plugin }) => plugin.id)).toContain(
      'azure-devops'
    )
  })

  it('verbindet und trennt den Ordner des Fensters; die Bestätigung liegt in den Daten der Erweiterung', async () => {
    const { route, files, data } = setUp()
    const page = fakePage(1)
    expect(await route.call(azureDevOps.state, undefined, page)).toEqual({ kind: 'none', suggestion: nord })
    expect(await route.call(azureDevOps.connect, nord, page)).toEqual({
      value: { kind: 'connected', connection: nord }
    })
    expect([...files.contents().keys()]).toEqual([FILE])
    expect(data()).toEqual({ connections: { '/repo': nord } })
    expect(await route.call(azureDevOps.disconnect, nord, page)).toEqual({ value: { kind: 'none', suggestion: nord } })
    expect([...files.contents().keys()]).toEqual([])
    expect(data()).toEqual({ connections: {} })
  })

  it('ohne offenen Ordner gibt es keine Verbindung', async () => {
    const { route, project } = setUp('')
    const page = fakePage(1)
    expect(await route.call(azureDevOps.state, undefined, page)).toEqual({ kind: 'none' })
    expect(await route.call(azureDevOps.connect, nord, page)).toEqual({ reason: 'unavailable' })
    expect(await route.call(azureDevOps.disconnect, nord, page)).toEqual({ reason: 'unavailable' })
    await route.call(azureDevOps.cancel, undefined, page)
    expect(project).not.toHaveBeenCalled()
  })

  it('Abbrechen endet mit „cancelled“ und ohne Datei', async () => {
    const { route, project, files } = setUp()
    project.mockImplementationOnce(untilAborted)
    const page = fakePage(1)
    const running = route.call(azureDevOps.connect, nord, page)
    await vi.waitFor(() => expect(project).toHaveBeenCalledOnce())
    await route.call(azureDevOps.cancel, undefined, page)
    expect(await running).toEqual({ reason: 'cancelled' })
    expect([...files.contents().keys()]).toEqual([])
  })

  it('schließt das Fenster, endet die Prüfung', async () => {
    const { route, project } = setUp()
    project.mockImplementationOnce(untilAborted)
    const page = fakePage(1)
    const running = route.call(azureDevOps.connect, nord, page)
    await vi.waitFor(() => expect(project).toHaveBeenCalledOnce())
    scopes.endScopeOf(page)
    expect(await running).toEqual({ reason: 'cancelled' })
  })

  it('abgeschaltet endet die Prüfung und die Route; eingeschaltet geht es ohne Neustart weiter', async () => {
    const { route, project, settings } = setUp()
    project.mockImplementationOnce(untilAborted)
    const page = fakePage(1)
    const running = route.call(azureDevOps.connect, nord, page)
    await vi.waitFor(() => expect(project).toHaveBeenCalledOnce())
    settings.set('pluginSwitches', { 'azure-devops': 'off' })
    expect(await running).toEqual({ reason: 'cancelled' })
    await expect(route.call(azureDevOps.state, undefined, page)).rejects.toThrow()
    settings.set('pluginSwitches', {})
    expect(await route.call(azureDevOps.connect, nord, page)).toEqual({
      value: { kind: 'connected', connection: nord }
    })
  })

  it('protokolliert bei einem Fehlschlag nichts', async () => {
    const { route, project, log } = setUp()
    project.mockResolvedValueOnce({ reason: 'signed-out' })
    expect(await route.call(azureDevOps.connect, nord, fakePage(1))).toEqual({ reason: 'signed-out' })
    expect(log.error).not.toHaveBeenCalled()
    expect(log.info).not.toHaveBeenCalled()
  })
})
