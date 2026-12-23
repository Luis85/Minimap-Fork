/** Verbinden, Bestätigen, Abbrechen und Trennen (azure-devops/02) mit Dateien im Speicher und einem Port, der zählt. */
import { describe, expect, it, vi } from 'vitest'
import { absolutePath, entryPath } from '@src/shared/brands'
import { createAzureConnections, createConfirmations, type ConfirmationData } from '@src/main/azure-devops'
import type { AzureAnswer, AzureDevOps, AzureProject } from '@src/main/ports/azure-devops'
import { connectionText } from '@src/shared/azure-devops/connection'
import { memoryFiles } from '@tests/fakes/memory-files'

const root = absolutePath('/repo')
const other = absolutePath('/andere')
const FILE = '.minimap/azure-devops/connection.json'
const nord = { organization: 'nordlicht', project: 'Nordlicht App' }
const sued = { organization: 'suedwind', project: 'Nordlicht App' }
const found: AzureAnswer<AzureProject> = { value: { id: 'a1', name: 'Nordlicht App' } }
const open = () => new AbortController().signal

/** Die Daten der Erweiterung im Speicher; `fails` lässt das nächste Speichern scheitern. */
function memoryData() {
  let data: Record<string, unknown> = {}
  const flags = { fails: false }
  const api: ConfirmationData = {
    loadData: async () => ({ data: structuredClone(data) }),
    saveData: async (next) => {
      if (flags.fails) return { reason: 'failed' }
      data = structuredClone({ ...next })
      return { saved: true }
    }
  }
  return { api, flags, read: () => data }
}

function setUp(entries: Record<string, string> = {}, origin?: string) {
  const files = memoryFiles(entries)
  const data = memoryData()
  const project = vi.fn<AzureDevOps['project']>(async () => found)
  const connections = createAzureConnections({
    azure: { project },
    readOrigin: async () => origin,
    files,
    confirmations: createConfirmations(data.api)
  })
  const text = async (): Promise<string | undefined> => {
    const read = await files.readText(root, entryPath(FILE))
    return 'reason' in read ? undefined : read.text
  }
  const write = (next: string) => files.update(root, entryPath(FILE), () => next)
  return { files, data, project, connections, text, write }
}

/** Ein Port, der wartet, bis der Test antwortet oder jemand abbricht. */
function delayed(project: ReturnType<typeof setUp>['project']) {
  let answer!: (value: AzureAnswer<AzureProject>) => void
  project.mockImplementationOnce(
    (_, signal) =>
      new Promise((resolve) => {
        answer = resolve
        signal.addEventListener('abort', () => resolve({ reason: 'cancelled' }))
      })
  )
  return { answer: (value: AzureAnswer<AzureProject>) => answer(value) }
}

describe('Verbinden', () => {
  it('prüft das Projekt, schreibt erst dann die Datei und merkt sich die Bestätigung', async () => {
    const { connections, project, text, data } = setUp()
    const probe = delayed(project)
    const running = connections.connect(root, nord, open())
    await vi.waitFor(() => expect(project).toHaveBeenCalledOnce())
    expect(await text()).toBeUndefined()
    expect(data.read()).toEqual({})
    expect(await connections.state(root)).toEqual({ kind: 'checking', connection: nord })
    probe.answer(found)
    expect(await running).toEqual({ value: { kind: 'connected', connection: nord } })
    expect(await text()).toBe(connectionText(nord))
    expect(data.read()).toEqual({ connections: { [root]: nord } })
    expect(await connections.confirmed(root)).toEqual(nord)
  })

  it.each([
    'program-missing',
    'extension-missing',
    'signed-out',
    'not-found-or-denied',
    'timeout',
    'unavailable'
  ] as const)('nach „%s“ gibt es weder Datei noch Bestätigung', async (reason) => {
    const { connections, project, text, data } = setUp()
    project.mockResolvedValueOnce({ reason })
    expect(await connections.connect(root, nord, open())).toEqual({ reason })
    expect(await text()).toBeUndefined()
    expect(data.read()).toEqual({})
    expect(await connections.state(root)).toEqual({ kind: 'none' })
  })

  it('Abbrechen beendet die Prüfung und lässt weder Datei noch Bestätigung zurück', async () => {
    const { connections, project, text, data } = setUp()
    delayed(project)
    const running = connections.connect(root, nord, open())
    await vi.waitFor(() => expect(project).toHaveBeenCalledOnce())
    await connections.cancel(root)
    expect(project.mock.calls[0]?.[1].aborted).toBe(true)
    expect(await running).toEqual({ reason: 'cancelled' })
    expect(await text()).toBeUndefined()
    expect(data.read()).toEqual({})
    expect(await connections.state(root)).toEqual({ kind: 'none' })
  })

  it('auch eine gelungene Antwort nach dem Abbruch schreibt nichts', async () => {
    const { connections, project, text } = setUp()
    const window = new AbortController()
    project.mockImplementationOnce(async () => {
      window.abort()
      return found
    })
    expect(await connections.connect(root, nord, window.signal)).toEqual({ reason: 'cancelled' })
    expect(await text()).toBeUndefined()
  })

  it.each([
    { ...nord, organization: 'https://evil.example' },
    { ...nord, organization: 'evil.example' },
    { ...nord, organization: '@geheim.txt' },
    { ...nord, project: '@C:/geheim.txt' },
    { ...nord, project: 'a/b' }
  ])('ein ungültiger Wert ruft az nicht auf: %j', async (input) => {
    const { connections, project, text } = setUp()
    expect(await connections.connect(root, input, open())).toEqual({ reason: 'invalid' })
    expect(project).not.toHaveBeenCalled()
    expect(await text()).toBeUndefined()
  })

  it('ohne gespeicherte Bestätigung verschwindet auch die neue Datei wieder', async () => {
    const { connections, data, text } = setUp()
    data.flags.fails = true
    expect(await connections.connect(root, nord, open())).toEqual({ reason: 'not-saved' })
    expect(await text()).toBeUndefined()
  })

  it('je Ordner läuft eine Prüfung, in einem anderen Ordner eine eigene', async () => {
    const { connections, project } = setUp()
    delayed(project)
    const first = connections.connect(root, nord, open())
    expect(await connections.connect(root, sued, open())).toEqual({ reason: 'busy' })
    expect(await connections.disconnect(root, nord)).toEqual({ reason: 'busy' })
    expect(await connections.connect(other, sued, open())).toEqual({ value: { kind: 'connected', connection: sued } })
    await connections.cancel(root)
    expect(await first).toEqual({ reason: 'cancelled' })
  })

  it('endet die Erweiterung, bricht sie die Prüfung ab', async () => {
    const { connections, project } = setUp()
    delayed(project)
    const running = connections.connect(root, nord, open())
    await vi.waitFor(() => expect(project).toHaveBeenCalledOnce())
    connections.dispose()
    expect(await running).toEqual({ reason: 'cancelled' })
  })
})

describe('Verbindung aus dem Repository', () => {
  it('löst ohne Bestätigung keinen Aufruf aus', async () => {
    const { connections, project } = setUp({ [FILE]: connectionText(nord) })
    expect(await connections.state(root)).toEqual({ kind: 'unconfirmed', connection: nord })
    expect(await connections.confirmed(root)).toBeUndefined()
    expect(project).not.toHaveBeenCalled()
  })

  it('bestätigt nach der Prüfung und lässt die geteilte Datei, wie sie ist', async () => {
    const shared = JSON.stringify({ version: 1, ...nord, note: 'vom Team' })
    const { connections, text } = setUp({ [FILE]: shared })
    expect(await connections.connect(root, nord, open())).toEqual({ value: { kind: 'connected', connection: nord } })
    expect(await text()).toBe(shared)
  })

  it('nach gescheiterter Prüfung bleibt die geteilte Datei unbestätigt', async () => {
    const { connections, project, data } = setUp({ [FILE]: connectionText(nord) })
    project.mockResolvedValueOnce({ reason: 'signed-out' })
    expect(await connections.connect(root, nord, open())).toEqual({ reason: 'signed-out' })
    expect(await connections.state(root)).toEqual({ kind: 'unconfirmed', connection: nord })
    expect(data.read()).toEqual({})
  })

  it('durch einen Pull geändert fragt sie neu und nennt die frühere; az bleibt still', async () => {
    const { connections, project, write } = setUp()
    await connections.connect(root, nord, open())
    project.mockClear()
    await write(connectionText(sued))
    expect(await connections.state(root)).toEqual({ kind: 'unconfirmed', connection: sued, before: nord })
    expect(await connections.confirmed(root)).toBeUndefined()
    // Die Oberfläche zeigte noch die alte: Sie gilt nicht für die neue Datei.
    expect(await connections.connect(root, nord, open())).toEqual({ reason: 'changed' })
    expect(await connections.disconnect(root, nord)).toEqual({ reason: 'changed' })
    expect(project).not.toHaveBeenCalled()
  })

  it('ändert sich die Datei während der Prüfung, gilt die Bestätigung nicht', async () => {
    const { connections, project, write, data } = setUp({ [FILE]: connectionText(nord) })
    project.mockImplementationOnce(async () => {
      await write(connectionText(sued))
      return found
    })
    expect(await connections.connect(root, nord, open())).toEqual({ reason: 'changed' })
    expect(data.read()).toEqual({})
  })

  it('entsteht während der Prüfung eine Datei, überschreibt er sie nicht', async () => {
    const { connections, project, files, text } = setUp()
    project.mockImplementationOnce(async () => {
      await files.makeFolder(root, entryPath('.minimap/azure-devops'), { parents: true })
      await files.update(root, entryPath(FILE), () => connectionText(sued), { expect: 'absent' })
      return found
    })
    expect(await connections.connect(root, nord, open())).toEqual({ reason: 'not-saved' })
    expect(await text()).toBe(connectionText(sued))
  })

  it.each([
    JSON.stringify({ version: 1, ...nord, organization: 'https://evil.example' }),
    JSON.stringify({ version: 1, ...nord, project: '@C:/geheim.txt' }),
    'kein json'
  ])('eine ungültige Datei ist keine Verbindung: %j', async (text) => {
    const { connections, project } = setUp({ [FILE]: text })
    expect(await connections.state(root)).toEqual({ kind: 'none' })
    expect(project).not.toHaveBeenCalled()
  })

  it('gilt je Ordner', async () => {
    const { connections } = setUp()
    await connections.connect(root, nord, open())
    const { connections: elsewhere } = setUp({ [FILE]: connectionText(nord) })
    expect(await elsewhere.state(root)).toEqual({ kind: 'unconfirmed', connection: nord })
  })
})

describe('Vorschlag aus origin', () => {
  it('nennt Organisation und Projekt, ohne az aufzurufen', async () => {
    const { connections, project } = setUp({}, 'https://nordlicht@dev.azure.com/nordlicht/Nordlicht%20App/_git/app')
    expect(await connections.state(root)).toEqual({ kind: 'none', suggestion: nord })
    expect(project).not.toHaveBeenCalled()
  })

  it.each(['https://evil.example/nordlicht/x/_git/app', 'https://dev.azure.com/nordlicht/%40geheim.txt/_git/app'])(
    'nimmt nichts aus %s',
    async (origin) => {
      const { connections } = setUp({}, origin)
      expect(await connections.state(root)).toEqual({ kind: 'none' })
    }
  )
})

describe('Trennen', () => {
  it('löscht Datei und Bestätigung; das Backlog bleibt', async () => {
    const backlog = '.minimap/azure-devops/backlog/7.md'
    const { connections, data, files, text } = setUp({ [backlog]: '# 7' })
    await connections.connect(root, nord, open())
    expect(await connections.disconnect(root, nord)).toEqual({ value: { kind: 'none' } })
    expect(await text()).toBeUndefined()
    expect(data.read()).toEqual({ connections: {} })
    expect([...files.contents().keys()]).toEqual([backlog])
  })

  it('kommt dieselbe Datei danach wieder, fragt er neu', async () => {
    const { connections, files } = setUp()
    await connections.connect(root, nord, open())
    await connections.disconnect(root, nord)
    await files.update(root, entryPath(FILE), () => connectionText(nord), { expect: 'absent' })
    expect(await connections.state(root)).toEqual({ kind: 'unconfirmed', connection: nord })
  })

  it('lässt sich die Bestätigung nicht löschen, bleibt die Verbindung', async () => {
    const { connections, data, text } = setUp()
    await connections.connect(root, nord, open())
    data.flags.fails = true
    expect(await connections.disconnect(root, nord)).toEqual({ reason: 'not-saved' })
    expect(await text()).toBe(connectionText(nord))
  })
})

describe('Bestätigungen', () => {
  it('zwei Ordner zugleich überschreiben sich nicht', async () => {
    const data = memoryData()
    const confirmations = createConfirmations(data.api)
    await Promise.all([confirmations.set(root, nord), confirmations.set(other, sued)])
    expect(data.read()).toEqual({ connections: { [root]: nord, [other]: sued } })
  })

  it('unlesbare oder ungültige Daten bestätigen nichts', async () => {
    const saveData = async () => ({ saved: true }) as const
    const broken = createConfirmations({ loadData: async () => ({ reason: 'unreadable' }), saveData })
    expect(await broken.of(root)).toBeUndefined()
    const thrown = createConfirmations({ loadData: () => Promise.reject(new Error('zu')), saveData })
    expect(await thrown.of(root)).toBeUndefined()
    const foreign = createConfirmations({
      loadData: async () => ({ data: { connections: { [root]: { organization: 'x' } } } }),
      saveData
    })
    expect(await foreign.of(root)).toBeUndefined()
  })
})
