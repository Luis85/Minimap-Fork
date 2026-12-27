/**
 * Ein MCP-Server von Ollama wechselt zwischen „dieser Ordner“ und „alle Ordner“ (app-rahmen/133, E134): Weder er noch
 * der Wert seiner Variablen geht dabei verloren, auch wenn etwas scheitert. An Profilen auf der Platte.
 */
import { beforeEach, describe, expect, it } from 'vitest'
import { APP_FILES, type AppData } from '@src/main/ports/app-data'
import { absolutePath } from '@src/shared/brands'
import type { McpServer } from '@src/shared/local-agent/mcp-servers'
import { ownWindow, settingsProfile } from '@tests/unit/main/settings/settings-profile.testutil'

const a = absolutePath('/a')
const SECRET = 'GEHEIM-4711'
const b: McpServer = { name: 'b', transport: { type: 'stdio', command: 'node', args: [], env: { K: SECRET } } }
const inFolder = { ollamaFolderMcpServers: { [a]: [b] } }
const forAll = { ollamaMcpServers: [b] }

let profile: ReturnType<typeof settingsProfile>
beforeEach(() => (profile = settingsProfile()))
type Started = ReturnType<typeof profile.start>

const refs = (settings: Started) => [
  ...settings.get('ollamaMcpServers'),
  ...(settings.get('ollamaFolderMcpServers')[a] ?? [])
]
type Listed = ReturnType<typeof refs>
/** Wie das Fenster „b“ setzt: Steht er nach einem halben Verschieben schon dort, ersetzt er ihn. */
const setB = (servers: Listed, there: Listed) => {
  const names = there.map(({ name }) => name)
  return { set: servers.find(({ name }) => name === 'b')!, ...(names.includes('b') && { replaces: 'b' }) }
}
/** So schickt es das Fenster: beide Änderungen in einem Zug, die für alle Ordner zuerst. */
const toAll = (settings: Started, servers = refs(settings)) =>
  settings.saveServers(
    [{ change: setB(servers, settings.get('ollamaMcpServers')) }, { folder: a, change: { remove: 'b' } }],
    ownWindow
  )
const toFolder = (settings: Started, servers = refs(settings)) =>
  settings.saveServers(
    [
      { change: { remove: 'b' } },
      { folder: a, change: setB(servers, settings.get('ollamaFolderMcpServers')[a] ?? []) }
    ],
    ownWindow
  )

const failing =
  (file: string, isBroken: () => boolean) =>
  (data: AppData): AppData => ({
    ...data,
    update: (one, ...rest) => (one === file && isBroken() ? { ok: false, reason: 'io' } : data.update(one, ...rest))
  })

describe('Der Klartext liegt noch an der alten Stelle', () => {
  it.each([
    ['in alle Ordner', inFolder, toAll],
    ['in den Ordner', forAll, toFolder]
  ])('ohne Schlüsselbund lehnt Minimap das Verschieben %s ab und ändert nichts', async (_case, old, move) => {
    profile.write('settings.json', old)
    profile.secrets.break('unavailable')
    const settings = profile.start()
    const before = profile.files()
    expect(await move(settings)).toEqual({ reason: 'unavailable' })
    expect(profile.files()).toEqual(before)
    expect(await profile.start().ollamaServers(a)).toEqual([b])
    // Gibt es ihn wieder, gelingt es aus demselben Formular, und der Wert übersteht den Neustart.
    profile.secrets.break(undefined)
    expect(await move(settings)).toEqual({ ok: true })
    expect(JSON.stringify(profile.files())).not.toContain(SECRET)
    expect(await profile.start().ollamaServers(a)).toEqual([b])
  })

  it('ein abgelegter Wert kommt nie als Klartext an die alte Stelle zurück', async () => {
    profile.write('settings.json', { ...inFolder, ollamaMcpServers: [{ ...b, name: 'c' }] })
    // Nur die Liste des Ordners zieht um.
    await profile.start(failing(APP_FILES.settingValues, () => true)).bringSecrets()
    profile.secrets.break('unavailable')
    const settings = profile.start()
    const before = profile.files()
    expect(await toAll(settings)).toEqual({ reason: 'unavailable' })
    expect(profile.files()).toEqual(before)
    expect(profile.secrets.values()).toEqual([SECRET])
  })
})

describe('Ein Schreiben scheitert', () => {
  it.each([
    ['der Ordner', forAll, toFolder, APP_FILES.folderSettings, false],
    ['der Ordner als Zweites', inFolder, toAll, APP_FILES.folderSettings, true],
    ['alle Ordner', inFolder, toAll, APP_FILES.settingValues, false],
    ['alle Ordner als Zweites', forAll, toFolder, APP_FILES.settingValues, true]
  ])('%s: Server und Wert bleiben, und der zweite Versuch gelingt', async (_case, old, move, file, isHalf) => {
    profile.write('settings.json', old)
    let isBroken = false
    const settings = profile.start(failing(file, () => isBroken))
    await settings.bringSecrets()
    const servers = refs(settings)
    isBroken = true
    // Nur bei einem halben Verschieben nennt die Antwort den Server, wie er am neuen Ort schon steht.
    const written = servers.find(({ name }) => name === 'b')
    expect(await move(settings, servers)).toEqual({ reason: 'failed', ...(isHalf && { written }) })
    expect(await settings.ollamaServers(a)).toEqual([b])
    expect(profile.secrets.values()).toEqual([SECRET])
    isBroken = false
    expect(await move(settings, servers)).toEqual({ ok: true })
    expect(await profile.start().ollamaServers(a)).toEqual([b])
    expect(refs(settings)).toHaveLength(1)
    expect(profile.secrets.values()).toEqual([SECRET])
  })

  it('ein neuer Wert, der in keiner Liste ankam, bleibt nicht im Schlüsselbund', async () => {
    const settings = profile.start(failing(APP_FILES.settingValues, () => true))
    expect(await settings.saveServers([{ change: { set: b } }], ownWindow)).toEqual({ reason: 'failed' })
    expect(profile.secrets.values()).toEqual([])
  })
})

describe('Eine Liste ist beim Nachlesen gesperrt', () => {
  /** `folder-settings.json` lässt sich nach `isArmed` ab dem nächsten Schreiben von `file` nicht mehr lesen. */
  function busyAfterWrite(file: string) {
    const state = { isArmed: false, isBusy: false }
    const change = (data: AppData): AppData => ({
      ...data,
      read: (one) => (state.isBusy && one === APP_FILES.folderSettings ? { ok: false, reason: 'io' } : data.read(one)),
      update(one, ...rest) {
        const saved = data.update(one, ...rest)
        state.isBusy ||= state.isArmed && one === file
        return saved
      }
    })
    return { state, change }
  }

  it('nach dem Speichern: Ihre Werte bleiben im Schlüsselbund', async () => {
    profile.write('settings.json', inFolder)
    const { state, change } = busyAfterWrite(APP_FILES.settingValues)
    const settings = profile.start(change)
    await settings.bringSecrets()
    state.isArmed = true
    expect(await settings.saveServers([{ change: { remove: 'g' } }], ownWindow)).toEqual({ ok: true })
    expect(profile.secrets.values()).toEqual([SECRET])
    expect(await profile.start().ollamaServers(a)).toEqual([b])
  })

  it('nach dem Umzug: Kein Wert verschwindet, und der nächste Start räumt den Klartext weg', async () => {
    profile.write('settings.json', inFolder)
    const { state, change } = busyAfterWrite(APP_FILES.folderSettings)
    const settings = profile.start(change)
    state.isArmed = true
    await settings.bringSecrets()
    expect(settings.standing().secrets).toEqual({ reason: 'plaintext-left' })
    const next = profile.start()
    expect(await next.ollamaServers(a)).toEqual([b])
    await next.bringSecrets()
    expect(next.standing().secrets).toEqual({ moved: true })
    expect(JSON.stringify(profile.files())).not.toContain(SECRET)
    expect(profile.secrets.values()).toEqual([SECRET])
  })
})
