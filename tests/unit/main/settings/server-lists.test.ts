/** Die MCP-Server von Ollama und ihre Variablen im Schlüsselbund (app-rahmen/133, E134), an Profilen auf der Platte. */
import { copyFileSync } from 'node:fs'
import { beforeEach, describe, expect, it } from 'vitest'
import { absolutePath } from '@src/shared/brands'
import type { StoredMcpServer } from '@src/shared/local-agent/mcp-servers'
import { ownWindow, settingsProfile } from '@tests/unit/main/settings/settings-profile.testutil'

const FIXTURE = 'fixtures/app-settings/settings-rights-before-move.json'
const SECRETS = ['ganz-geheimer-wert-4711', 'eu-geheim', 'ordner-geheimnis-0815']
const a = absolutePath('/projekte/a')
const other = absolutePath('/projekte/anders')

let profile: ReturnType<typeof settingsProfile>
beforeEach(() => {
  profile = settingsProfile()
  copyFileSync(FIXTURE, profile.at('settings.json'))
})

/** Die Dateien des Profils, in denen Klartext steht. */
const plaintextIn = () =>
  Object.entries(profile.files()).flatMap(([name, text]) => (SECRETS.some((one) => text.includes(one)) ? [name] : []))
const envIn = (servers: { transport: object }[], name = 'API_KEY') =>
  (servers[0]?.transport as { env?: Record<string, unknown> } | undefined)?.env?.[name]
const stdio = (name: string, env: Record<string, unknown>) =>
  ({ name, transport: { type: 'stdio', command: 'node', args: [], env } }) as StoredMcpServer

describe('Umzug in den Schlüsselbund', () => {
  it('lässt keinen Klartext zurück, auch nicht in den Kopien, und jeder Server startet wie vorher', async () => {
    const settings = profile.start()
    const before = [await settings.ollamaServers(a), await settings.ollamaServers(other)]
    expect(before[0]!.map(({ name }) => name)).toEqual(['tickets', 'wetter', 'docs'])
    expect(envIn(before[1]!)).toBe(SECRETS[0])
    await settings.bringSecrets()
    expect(plaintextIn()).toEqual([])
    expect(profile.secrets.values().sort()).toEqual([...SECRETS].sort())
    expect([await settings.ollamaServers(a), await settings.ollamaServers(other)]).toEqual(before)
    expect(settings.standing().secrets).toEqual({ moved: true })
    expect(profile.json('settings-before-4.json')).toHaveProperty('ollamaMcpServers')

    const files = profile.files()
    const again = profile.start()
    await again.bringSecrets()
    expect(profile.files()).toEqual(files)
    expect(await again.ollamaServers(a)).toEqual(before[0])
  })

  it('nennt weder Fenster noch Ereignis noch Protokoll einen Wert, vor und nach dem Umzug', async () => {
    const settings = profile.start()
    const told = () => JSON.stringify([settings.all(), settings.standing(), profile.broadcast.mock.calls, profile.published.mock.calls, profile.log.error.mock.calls, profile.log.info.mock.calls]) // prettier-ignore
    expect(envIn(settings.all().ollamaMcpServers)).toEqual({ secret: expect.any(String) as string })
    for (const secret of SECRETS) expect(told()).not.toContain(secret)
    await settings.bringSecrets()
    profile.secrets.break('failed')
    expect(await settings.ollamaServers(other)).toHaveLength(1)
    await settings.saveServers([{ change: { set: stdio('neu', { KEY: SECRETS[0] }) } }], ownWindow)
    expect(profile.log.error).toHaveBeenCalled()
    for (const secret of SECRETS) expect(told()).not.toContain(secret)
  })

  it.each(['unavailable', 'failed'] as const)(
    'ohne Schlüsselbund (%s) läuft alles weiter wie bisher',
    async (reason) => {
      profile.secrets.break(reason)
      const old = profile.files()['settings.json']
      const settings = profile.start()
      await settings.bringSecrets()
      expect(profile.files()['settings.json']).toBe(old)
      expect(envIn(await settings.ollamaServers(other))).toBe(SECRETS[0])
      expect(settings.standing().secrets).toEqual({ reason })
      // Neu entsteht kein Klartext, auch nicht in den Kopien, die der Umzug der übrigen Einstellungen anlegt.
      expect(plaintextIn()).toEqual(['settings.json'])
      profile.secrets.break(undefined)
      const next = profile.start()
      await next.bringSecrets()
      expect(plaintextIn()).toEqual([])
      expect(envIn(await next.ollamaServers(other))).toBe(SECRETS[0])
    }
  )

  it('lässt liegen, was vom abgelegten Wert abweicht, und sagt es', async () => {
    await profile.start().bringSecrets()
    const old = profile.json('settings.json')
    profile.write('settings.json', { ...old, ollamaMcpServers: [stdio('wetter', { API_KEY: 'spaeter-anders', REGION: SECRETS[1] })] }) // prettier-ignore
    const settings = profile.start()
    await settings.bringSecrets()
    expect(envIn(await settings.ollamaServers(other))).toBe(SECRETS[0])
    expect(settings.standing().secrets).toEqual({ reason: 'plaintext-left' })
    expect(JSON.stringify(profile.json('settings.json'))).toContain('spaeter-anders')
    expect(plaintextIn()).toEqual([])
  })

  it('räumt eine volle Kopie aus einem früheren Stand auf, auch von Servern, die es nicht mehr gibt', async () => {
    const gone = [stdio('entfernt', { KEY: 'nur-noch-in-der-kopie' })]
    profile.write('settings-before-1.json', {
      ...profile.json('settings.json'),
      ollamaFolderMcpServers: { [a]: gone, '/projekte/fort': gone },
      language: 'en'
    })
    const settings = profile.start()
    await settings.bringSecrets()
    expect(JSON.stringify(profile.files())).not.toContain('nur-noch-in-der-kopie')
    expect(plaintextIn()).toEqual([])
    expect(profile.json('settings-before-1.json')).toMatchObject({ language: 'en' })
    expect(settings.standing().secrets).toEqual({ moved: true })
    expect(envIn(await settings.ollamaServers(other))).toBe(SECRETS[0])
  })

  it.each([
    ['ein Objekt statt der Liste', { wetter: stdio('wetter', { KEY: 'versteckt-1' }) }],
    [
      '`env` als Liste',
      [{ name: 'w', transport: { type: 'stdio', command: 'n', args: [], env: ['KEY=versteckt-1'] } }]
    ],
    ['ein Wert als Objekt', [stdio('w', { KEY: { value: 'versteckt-1' } })]],
    [
      '`headers` neben `url`',
      [{ name: 'w', transport: { type: 'http', url: 'https://x.example', headers: { a: 'versteckt-1' } } }]
    ]
  ])('%s: Das Geheimnis kommt in keine Kopie, und der Umzug heißt unvollständig', async (_name, list) => {
    const old = { ollamaMcpServers: list, ollamaFolderMcpServers: { [a]: list, [other]: [stdio('gut', {})] } }
    profile.write('settings.json', old)
    // Auch eine volle Kopie aus einem früheren Stand.
    profile.write('settings-before-1.json', { ...old, language: 'en' })
    const settings = profile.start()
    await settings.bringSecrets()
    const { 'settings.json': kept, ...others } = profile.files()
    expect(kept).toContain('versteckt-1')
    expect(JSON.stringify(others)).not.toContain('versteckt-1')
    expect(settings.standing().secrets).toEqual({ reason: 'plaintext-left' })
    expect(profile.json('settings-before-1.json')).toMatchObject({ language: 'en' })
    expect(await settings.ollamaServers(a)).toEqual([])
    // Berichtigt der Nutzer die Datei, ist nichts mehr offen.
    profile.write('settings.json', { language: 'en' })
    await settings.bringSecrets()
    expect(settings.standing().secrets).toEqual({ moved: true })
  })

  it.each([
    ['setting-values.json', 'settings-before-4.json'],
    ['folder-settings.json', 'settings-before-5.json']
  ])('bricht der Umzug vor %s ab, steht auch in der Kopie davor kein Wert', async (file, copy) => {
    const settings = profile.start((data) => ({
      ...data,
      update: (one, ...rest) =>
        one === file && profile.files()[copy] !== undefined ? { ok: false, reason: 'io' } : data.update(one, ...rest)
    }))
    await settings.bringSecrets()
    expect(profile.files()).toHaveProperty([copy])
    expect(plaintextIn()).toEqual(['settings.json'])
  })

  it('zwei Prozesse zugleich: Einer legt ab, keiner verliert einen Wert', async () => {
    const [one, two] = [profile.start(), profile.start()]
    await Promise.all([one.bringSecrets(), two.bringSecrets()])
    for (const settings of [one, two]) expect(envIn(await settings.ollamaServers(other))).toBe(SECRETS[0])
    expect(plaintextIn()).toEqual([])
    expect(profile.secrets.values().sort()).toEqual([...SECRETS].sort())
  })

  it('eine Liste, die nicht passt, startet nichts, steht als unlesbar da, und ihr Klartext kommt nicht in die neue Ablage', async () => {
    const broken = { ...stdio('wetter', { API_KEY: SECRETS[0] }), fremd: true }
    profile.write('settings.json', { ollamaMcpServers: [broken] })
    const settings = profile.start()
    await settings.bringSecrets()
    expect(await settings.ollamaServers(other)).toEqual([])
    expect(settings.standing()).toEqual({
      unreadable: [{ key: 'ollamaMcpServers' }],
      secrets: { reason: 'plaintext-left' }
    })
    expect(plaintextIn()).not.toContain('setting-values.json')
  })
})

describe('Speichern aus dem Formular', () => {
  it('legt neue Werte ab, behält Verweise und räumt auf, was keine Liste mehr nennt', async () => {
    const settings = profile.start()
    await settings.bringSecrets()
    const [wetter] = settings.get('ollamaMcpServers')
    const kept = { ...wetter!, name: 'wetter2' }
    expect(await settings.saveServers([{ change: { set: kept, replaces: 'wetter' } }], ownWindow)).toEqual({
      ok: true
    })
    const added = { set: stdio('neu', { KEY: 'frisch' }) }
    expect(await settings.saveServers([{ change: added }], ownWindow)).toEqual({ ok: true })
    const servers = await settings.ollamaServers(other)
    expect(servers.map(({ name }) => name)).toEqual(['wetter2', 'docs', 'neu'])
    expect(envIn(servers)).toBe(SECRETS[0])
    expect(envIn(servers.slice(2), 'KEY')).toBe('frisch')
    expect(JSON.stringify(profile.files())).not.toContain('frisch')
    for (const remove of ['wetter2', 'docs', 'neu'])
      expect(await settings.saveServers([{ change: { remove } }], ownWindow)).toEqual({ ok: true })
    expect(profile.secrets.values()).toEqual([SECRETS[2]])
  })

  it('nimmt Werte nur vom Besitzer und nur Verweise, die schon in einer Liste stehen', async () => {
    const settings = profile.start()
    const foreign = await profile.secrets.put('fremdes-geheimnis')
    const set = stdio('neu', { KEY: 'ref' in foreign ? foreign.ref : '' })
    expect(await settings.saveServers([{ change: { set } }], ownWindow)).toEqual({ reason: 'invalid' })
    for (const kind of ['core', 'gate', 'external'] as const)
      expect(await settings.saveServers([{ change: { remove: 'wetter' } }], { kind })).toEqual({
        reason: 'not-allowed'
      })
    expect(await settings.ollamaServers(other)).toHaveLength(2)
  })

  it('ohne Schlüsselbund: kein neuer Klartext; ändern und entfernen, was da ist, geht', async () => {
    profile.secrets.break('unavailable')
    const settings = profile.start()
    const old = profile.files()
    expect(await settings.saveServers([{ change: { set: stdio('neu', { KEY: 'frisch' }) } }], ownWindow)).toEqual({ reason: 'unavailable' }) // prettier-ignore
    expect(profile.files()).toEqual(old)
    const [wetter] = settings.get('ollamaMcpServers')
    expect(
      await settings.saveServers(
        [{ change: { set: { ...wetter!, name: 'umbenannt' }, replaces: 'wetter' } }],
        ownWindow
      )
    ).toEqual({
      ok: true
    })
    const [renamed] = await settings.ollamaServers(other)
    expect([renamed!.name, envIn([renamed!])]).toEqual(['umbenannt', SECRETS[0]])
    expect(profile.files()['setting-values.json']).not.toContain(SECRETS[0])
  })
})
