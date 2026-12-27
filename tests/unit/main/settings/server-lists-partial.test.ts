/**
 * Der Umzug der MCP-Server von Ollama kommt nur zum Teil an (app-rahmen/133, E134): Kein Ordner verliert dadurch seine
 * Server oder deren Werte. An Profilen auf der Platte.
 */
import { beforeEach, describe, expect, it } from 'vitest'
import { APP_FILES, type AppData } from '@src/main/ports/app-data'
import { absolutePath } from '@src/shared/brands'
import type { McpServer } from '@src/shared/local-agent/mcp-servers'
import { ownWindow, settingsProfile } from '@tests/unit/main/settings/settings-profile.testutil'

const a = absolutePath('/a')
const b = absolutePath('/b')
const stdio = (name: string, value: string): McpServer => ({ name, transport: { type: 'stdio', command: 'node', args: [], env: { K: value } } }) // prettier-ignore
const FOLDERS = 'folder-settings.json'
const LIST = 'core.ollamaFolderMcpServers'

let profile: ReturnType<typeof settingsProfile>
beforeEach(() => (profile = settingsProfile()))

it('ein kaputter Eintrag eines Ordners: Der Server des anderen startet weiter, auch nach dem Neustart', async () => {
  profile.write('settings.json', { ollamaFolderMcpServers: { [a]: [stdio('x', 'S1')], [b]: [stdio('y', 'S2')] } })
  profile.write(FOLDERS, { [a]: 'kaputt' })
  const settings = profile.start()
  await settings.bringSecrets()
  for (const one of [settings, profile.start()]) {
    expect(await one.ollamaServers(b)).toEqual([stdio('y', 'S2')])
    expect(await one.ollamaServers(a)).toEqual([])
    expect(one.standing().unreadable).toContainEqual({ key: 'ollamaFolderMcpServers', folder: a })
  }
  // Der Klartext des einen bleibt als einzige Fassung liegen, der des anderen ist weg.
  expect(settings.standing().secrets).toEqual({ reason: 'plaintext-left' })
  expect(profile.files()['settings.json']).toContain('S1')
  expect(profile.files()['settings.json']).not.toContain('S2')
  expect(profile.secrets.values()).toEqual(['S2'])
})

it('ein zweiter Prozess trägt mitten im Umzug etwas ein: Nur der Wert, der nicht ankam, geht aus dem Schlüsselbund', async () => {
  profile.write('settings.json', { ollamaFolderMcpServers: { [a]: [stdio('x', 'S1')], [b]: [stdio('y', 'S2')] } })
  const other = { name: 'neu', transport: { type: 'http', url: 'http://127.0.0.1:1/mcp' } }
  let isArmed = true
  const racing = (data: AppData): AppData => ({
    ...data,
    update(file, ...rest) {
      if (file === APP_FILES.folderSettings && isArmed && profile.secrets.values().length === 2) {
        isArmed = false
        data.update(file, (all) => ({ ...(all as object), [a]: { [LIST]: [other] } }))
      }
      return data.update(file, ...rest)
    }
  })
  const settings = profile.start(racing)
  await settings.bringSecrets()
  expect(isArmed).toBe(false)
  for (const one of [settings, profile.start()]) {
    expect(await one.ollamaServers(a)).toEqual([other])
    expect(await one.ollamaServers(b)).toEqual([stdio('y', 'S2')])
  }
  expect(profile.secrets.values()).toEqual(['S2'])
  expect(settings.standing().secrets).toEqual({ reason: 'plaintext-left' })
  expect(profile.files()['settings.json']).toContain('S1')
})

describe('Windows: ein Ordner in zwei Schreibweisen', () => {
  const [one, two, z] = ['C:\\Proj', 'c:\\proj', 'C:\\Z'].map((path) => absolutePath(path)) as [typeof a, typeof a, typeof a] // prettier-ignore
  beforeEach(() => (profile = settingsProfile({ paths: 'win32' })))

  it('wird vor dem Umzug einer mit allen Servern, und ein unbeteiligter behält seine', async () => {
    const lists = { [one]: [stdio('x', 'S1')], [two]: [stdio('y', 'S2')], [z]: [stdio('z', 'S3')] }
    profile.write('settings.json', { ollamaFolderMcpServers: lists })
    const settings = profile.start()
    const expected = [stdio('x', 'S1'), stdio('y', 'S2')]
    expect(await settings.ollamaServers(one)).toEqual(expected)
    await settings.bringSecrets()
    for (const each of [settings, profile.start()]) {
      expect(await each.ollamaServers(two)).toEqual(expected)
      expect(await each.ollamaServers(z)).toEqual([stdio('z', 'S3')])
    }
    expect(settings.standing().secrets).toEqual({ moved: true })
    expect(profile.files()['settings.json']).not.toMatch(/S[123]/)
  })

  it('mit demselben Server in beiden: Der erste gilt, der Wert des zweiten bleibt liegen', async () => {
    profile.write('settings.json', { ollamaFolderMcpServers: { [one]: [stdio('x', 'S1')], [two]: [stdio('x', 'S2')] } })
    const settings = profile.start()
    await settings.bringSecrets()
    expect(await settings.ollamaServers(one)).toEqual([stdio('x', 'S1')])
    expect(settings.standing().secrets).toEqual({ reason: 'plaintext-left' })
    expect(profile.files()['settings.json']).toContain('S2')
    expect(profile.files()['settings.json']).not.toContain('S1')
  })

  it('Speichern ohne Schlüsselbund ersetzt beide', async () => {
    profile.write('settings.json', { ollamaFolderMcpServers: { [one]: [stdio('x', 'S1')], [two]: [stdio('y', 'S2')] } })
    profile.secrets.break('unavailable')
    for (const remove of ['x', 'y'])
      expect(await profile.start().saveServers([{ folder: two, change: { remove } }], ownWindow)).toEqual({ ok: true })
    expect(await profile.start().ollamaServers(one)).toEqual([])
  })
})
