/**
 * Änderungen an den MCP-Servern von Ollama, während etwas anderes läuft oder das Fenster weniger sieht (app-rahmen/133):
 * Jede gilt der Liste, wie sie dann gespeichert ist, und kein Wert verschwindet, von dem niemand sicher weiß, dass er übrig
 * ist. An Profilen auf der Platte.
 */
import { beforeEach, describe, expect, it } from 'vitest'
import { APP_FILES, type AppData } from '@src/main/ports/app-data'
import { noWorktrees } from '@src/main/settings'
import { absolutePath } from '@src/shared/brands'
import type { McpServer } from '@src/shared/local-agent/mcp-servers'
import { ownWindow, settingsProfile } from '@tests/unit/main/settings/settings-profile.testutil'

const a = absolutePath('/a')
const b = absolutePath('/b')
const w = absolutePath('/w')
const stdio = (name: string, value: string): McpServer => ({ name, transport: { type: 'stdio', command: 'node', args: [], env: { K: value } } }) // prettier-ignore
const http = (name: string): McpServer => ({ name, transport: { type: 'http', url: 'http://127.0.0.1:1/mcp' } })
const io = { ok: false, reason: 'io' } as const

let profile: ReturnType<typeof settingsProfile>
beforeEach(() => (profile = settingsProfile()))

/** Ein Start, bei dem sich eine Datei sperren lässt, wie von einem anderen Programm. */
function lockable(file: string, isBusy = false) {
  const lock = { isBusy }
  const settings = profile.start((data: AppData) => ({
    ...data,
    read: (one) => (one === file && lock.isBusy ? io : data.read(one)),
    update: (one, ...rest) => (one === file && lock.isBusy ? io : data.update(one, ...rest))
  }))
  return { lock, settings }
}

it('zwei Server entfernt, während der Umzug noch auf den Schlüsselbund wartet: Beide bleiben weg', async () => {
  profile.write('settings.json', { ollamaMcpServers: [http('a'), http('b'), stdio('s', 'WERT')] })
  const settings = profile.start()
  settings.all()
  const moving = settings.bringSecrets()
  const removed = ['a', 'b'].map((remove) => settings.saveServers([{ change: { remove } }], ownWindow))
  await moving
  expect(await Promise.all(removed)).toEqual([{ ok: true }, { ok: true }])
  for (const one of [settings, profile.start()]) expect(await one.ollamaServers(a)).toEqual([stdio('s', 'WERT')])
})

it('zwei Fenster legen denselben Namen an: Der zweite hört „vergeben“, und nur der Wert des ersten liegt ab', async () => {
  const settings = profile.start()
  const add = (value: string) => settings.saveServers([{ change: { set: stdio('b', value) } }], ownWindow)
  expect(await Promise.all([add('EINS'), add('ZWEI')])).toEqual([{ ok: true }, { reason: 'duplicate' }])
  expect(await profile.start().ollamaServers(a)).toEqual([stdio('b', 'EINS')])
  expect(profile.secrets.values()).toEqual(['EINS'])
})

it('ein anderer Prozess trägt den Namen ein, während der Schlüsselbund ablegt: vergeben, und nichts bleibt übrig', async () => {
  const settings = profile.start()
  const put = profile.secrets.put
  profile.secrets.put = async (value) => {
    profile.secrets.put = put
    await profile.start().saveServers([{ change: { set: http('b') } }], ownWindow)
    return put(value)
  }
  expect(await settings.saveServers([{ change: { set: stdio('b', 'WERT') } }], ownWindow)).toEqual({
    reason: 'duplicate'
  })
  expect(await profile.start().ollamaServers(a)).toEqual([http('b')])
  expect(profile.secrets.values()).toEqual([])
})

it('ein Server desselben Namens, den das Fenster nicht zeigte, wird beim Verschieben nicht ersetzt', async () => {
  profile.write('settings.json', {
    ollamaMcpServers: [stdio('s', 'ALLE')],
    ollamaFolderMcpServers: { [a]: [stdio('s', 'ALT')] }
  })
  await profile.start().bringSecrets()
  const { lock, settings } = lockable(APP_FILES.folderSettings, true)
  const [all] = settings.all().ollamaMcpServers
  expect(settings.all().ollamaFolderMcpServers).toEqual({})
  lock.isBusy = false
  const move = [{ change: { remove: 's' } }, { folder: a, change: { set: all! } }]
  expect(await settings.saveServers(move, ownWindow)).toEqual({ reason: 'duplicate' })
  expect(profile.secrets.values().sort()).toEqual(['ALLE', 'ALT'])
  expect(await profile.start().ollamaServers(a)).toEqual([stdio('s', 'ALT')])
})

it('ein Worktree, der nur erbt, behält bei der ersten Änderung die übrigen geerbten Server', async () => {
  const worktrees = {
    ...noWorktrees,
    linkOf: (path: string) => (path === w ? ({ kind: 'worktree', folder: w, counterpart: a } as const) : ({ kind: 'own' } as const)), // prettier-ignore
    worktreesOf: (main: string) => (main === a ? [w] : [])
  }
  profile = settingsProfile({ worktrees })
  profile.write('settings.json', { ollamaFolderMcpServers: { [a]: [http('x'), stdio('y', 'WERT')] } })
  const settings = profile.start()
  await settings.bringSecrets()
  expect(await settings.saveServers([{ folder: w, change: { set: http('x') } }], ownWindow)).toEqual({ reason: 'duplicate' }) // prettier-ignore
  expect(await settings.saveServers([{ folder: w, change: { remove: 'x' } }], ownWindow)).toEqual({ ok: true })
  const next = profile.start()
  expect(await next.ollamaServers(w)).toEqual([stdio('y', 'WERT')])
  expect(await next.ollamaServers(a)).toHaveLength(2)
})

describe('Klartext, von dem niemand weiß', () => {
  it.each([
    ['settings.json', APP_FILES.settings],
    ['eine Kopie', 'settings-before-4.json']
  ])('%s lässt sich nach dem Umzug nicht mehr lesen: Minimap meldet ihn nicht als gelungen', async (_case, file) => {
    profile.write('settings.json', { ollamaMcpServers: [stdio('s', 'S-KLAR')] })
    if (file !== APP_FILES.settings) profile.write(file, { ollamaMcpServers: [stdio('s', 'S-KLAR')] })
    const lock = { isArmed: true, isBusy: false }
    const settings = profile.start((data) => ({
      ...data,
      read: (one) => (one === file && lock.isBusy ? io : data.read(one)),
      update(one, ...rest) {
        if (one === file && lock.isBusy) return io
        const saved = data.update(one, ...rest)
        // Der Verweis steht; ab da hält ein anderes Programm die Datei.
        lock.isBusy ||= lock.isArmed && one === APP_FILES.settingValues && profile.secrets.values().length > 0
        return saved
      }
    }))
    await settings.bringSecrets()
    expect(profile.files()[file]).toContain('S-KLAR')
    expect(settings.standing().secrets).toEqual({ reason: 'plaintext-left' })
    lock.isArmed = lock.isBusy = false
    await settings.bringSecrets()
    expect(settings.standing().secrets).toEqual({ moved: true })
    expect(JSON.stringify(profile.files())).not.toContain('S-KLAR')
  })

  it.each(['{ kaputt', { version: 99 }])('eine unlesbare Kopie (%j) zählt als Klartext', async (content) => {
    profile.write('settings-before-4.json', content)
    const settings = profile.start()
    await settings.bringSecrets()
    expect(settings.standing().secrets).toEqual({ reason: 'plaintext-left' })
  })
})

describe('Die neue Ablage ersetzt eine kaputte', () => {
  it.each([
    ['folder-settings.json', a, b],
    ['setting-values.json', undefined, undefined]
  ])('%s: Werte, die nur die kaputte nannte, bleiben; was der Nutzer entfernt, geht', async (file, place, next) => {
    const settings = profile.start()
    const save = async (folder: typeof place, change: Parameters<typeof settings.saveServers>[0][number]['change']) =>
      expect(await settings.saveServers([{ folder, change }], ownWindow)).toEqual({ ok: true })
    await save(place, { set: stdio('s', 'WERT') })
    await save(place, { set: http('t') })
    profile.write(file, '{ kaputt')
    await save(next, { set: stdio('neu', 'NEU') })
    expect(profile.secrets.values().sort()).toEqual(['NEU', 'WERT'])
    await save(next, { remove: 'neu' })
    expect(profile.secrets.values()).toEqual(['WERT'])
  })
})
