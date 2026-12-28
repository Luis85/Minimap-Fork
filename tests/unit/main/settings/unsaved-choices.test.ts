/**
 * Eine Wahl, die sich nicht speichern ließ (app-rahmen/133): Sie gilt überall, bis sie gespeichert ist, kommt dann über das,
 * was die Datei sagt, und nichts, was sie nicht betraf, geht dabei verloren. An Profilen auf der Platte.
 */
import { beforeEach, describe, expect, it } from 'vitest'
import { APP_FILES, type AppData } from '@src/main/ports/app-data'
import { absolutePath } from '@src/shared/brands'
import type { Plugin } from '@src/shared/plugins/define'
import { corePlugins } from '@src/shared/plugins'
import { isSwitchedOff } from '@src/shared/plugins/order'
import type { SettingChange } from '@src/shared/settings'
import { ownWindow, settingsProfile } from '@tests/unit/main/settings/settings-profile.testutil'

const a = absolutePath('/a')
const c = absolutePath('/c')
const io = { ok: false, reason: 'io' } as const

let profile: ReturnType<typeof settingsProfile>
beforeEach(() => (profile = settingsProfile()))

/** Ein Start, bei dem sich eine Datei sperren lässt: ganz oder nur gegen das Schreiben. */
function lockable(file: string, isBusy: 'no' | 'read' | 'write' = 'no') {
  const lock = { isBusy }
  const settings = profile.start((data: AppData) => ({
    ...data,
    read: (one) => (one === file && lock.isBusy === 'read' ? io : data.read(one)),
    update: (one, ...rest) => (one === file && lock.isBusy !== 'no' ? io : data.update(one, ...rest))
  }))
  return { lock, settings }
}
type Started = ReturnType<typeof lockable>['settings']
const choose = (settings: Started, change: object, folder = a) => settings.fromWindow(change as SettingChange, ownWindow, folder) // prettier-ignore

const SWITCHES = ['mcpServerMinimap', 'mcpServerInbox', 'mcpServerExtensions', 'mcpEndpointAutoStart'] as const

describe.each(['read', 'write'] as const)('setting-values.json ist gesperrt (%s)', (kind) => {
  it.each(SWITCHES)('%s bleibt nach der Sperre aus und steht dann in der Datei', (key) => {
    profile.write('setting-values.json', { [`core.${key}`]: true })
    const { lock, settings } = lockable(APP_FILES.settingValues)
    const mounts = [settings.get(key) ? 'an' : 'aus']
    settings.onSet((changed) => {
      const now = settings.get(key) ? 'an' : 'aus'
      if (changed === key && now !== mounts.at(-1)) mounts.push(now)
    })
    lock.isBusy = kind
    choose(settings, { key, value: false })
    settings.standing()
    lock.isBusy = 'no'
    // Irgendwer liest einen anderen Schlüssel mit Rechten.
    for (const other of SWITCHES) if (other !== key) settings.get(other)
    expect(settings.get(key)).toBe(false)
    expect(mounts).toEqual(['an', 'aus'])
    void settings.shutdown()
    expect(settings.isSaved(key)).toBe(true)
    expect(profile.start().get(key)).toBe(false)
  })

  it('eine abgeschaltete Erweiterung bleibt aus', () => {
    profile.write('setting-values.json', { 'core.pluginSwitches': { u: 'on', x: 'off' } })
    const { lock, settings } = lockable(APP_FILES.settingValues)
    const seen = settings.all().pluginSwitches
    lock.isBusy = kind
    choose(settings, { key: 'pluginSwitches', value: { ...seen, u: 'off' } })
    lock.isBusy = 'no'
    settings.get('mcpServerInbox')
    expect(settings.get('pluginSwitches')).toEqual({ u: 'off', x: 'off' })
    void settings.shutdown()
    expect(profile.start().get('pluginSwitches')).toEqual({ u: 'off', x: 'off' })
  })
})

it('eine Einstellung ohne Rechte holt das Speichern beim Beenden nach', () => {
  const { lock, settings } = lockable(APP_FILES.settingValues)
  settings.get('autoSave')
  lock.isBusy = 'write'
  settings.set('autoSave', true)
  lock.isBusy = 'no'
  void settings.shutdown()
  expect(profile.start().get('autoSave')).toBe(true)
})

describe('Bildregeln', () => {
  const images = (value: object) => ({ key: 'markdownImageAccess', value: { [a]: value } })

  it.each(['read', 'write'] as const)(
    'eine entfernte Freigabe kommt mit der nächsten Wahl nicht zurück (%s)',
    (kind) => {
      profile.write('settings.json', { markdownImageAccess: { [a]: { 'x.example': 'allow' } } })
      const { lock, settings } = lockable(APP_FILES.folderSettings)
      settings.all()
      lock.isBusy = kind
      choose(settings, images({}))
      expect(settings.applied('markdownImageAccess')[a]).toEqual({})
      lock.isBusy = 'no'
      choose(settings, images({ 'y.example': 'block' }))
      for (const one of [settings, profile.start()])
        expect(one.applied('markdownImageAccess')[a]).toEqual({ 'y.example': 'block' })
    }
  )

  it('beim Start gesperrt: Setzen und wieder Entfernen lässt keine Freigabe zurück', async () => {
    profile.write('settings.json', { markdownImageAccess: { [a]: { 'x.example': 'allow', 'z.example': 'block' } } })
    profile.start()
    const { lock, settings } = lockable(APP_FILES.folderSettings, 'read')
    settings.all()
    choose(settings, images({ 'x.example': 'allow' }))
    choose(settings, images({}))
    lock.isBusy = 'no'
    expect(settings.get('markdownImageAccess')[a]).toEqual({ 'z.example': 'block' })
    // Der erste, der danach liest, stößt das Nachholen an.
    await Promise.resolve()
    expect(profile.start().get('markdownImageAccess')[a]).toEqual({ 'z.example': 'block' })
  })

  it('settings.json vor dem Umzug gesperrt: Setzen und wieder Entfernen lässt keine Freigabe zurück', async () => {
    profile.write('settings.json', { markdownImageAccess: { [a]: { 'x.example': 'allow', 'z.example': 'block' } } })
    const { lock, settings } = lockable(APP_FILES.settings, 'read')
    expect(settings.all().markdownImageAccess).toEqual({})
    choose(settings, images({ 'x.example': 'allow' }))
    choose(settings, images({}))
    lock.isBusy = 'no'
    expect(settings.get('markdownImageAccess')[a]).toEqual({ 'z.example': 'block' })
    await Promise.resolve()
    void settings.shutdown()
    expect(profile.start().applied('markdownImageAccess')[a]).toEqual({ 'z.example': 'block' })
  })

  it('was ein anderer Prozess danach in einem anderen Ordner wählte, bleibt beim Nachholen', () => {
    const { lock, settings } = lockable(APP_FILES.folderSettings)
    settings.all()
    lock.isBusy = 'write'
    choose(settings, images({ 'x.example': 'block' }))
    const other = profile.start()
    other.fromWindow({ key: 'markdownImageAccess', value: { [c]: { 'c.example': 'block' } } }, ownWindow, c)
    lock.isBusy = 'no'
    void settings.shutdown()
    expect(profile.start().get('markdownImageAccess')).toEqual({
      [a]: { 'x.example': 'block' },
      [c]: { 'c.example': 'block' }
    })
  })
})

it('Schalter: War die Datei nur beim Start gesperrt, löscht ein Klick kein gespeichertes „aus“', () => {
  // Irgendeine abschaltbare, damit der Test beim Entfernen einer Erweiterung bleibt.
  const isOnByDefault = (one: Pick<Plugin, 'switch' | 'defaultSwitch'>) =>
    one.switch !== 'fixed' && one.defaultSwitch !== 'off'
  const plugin = corePlugins.find(isOnByDefault)
  profile.write('setting-values.json', { 'core.pluginSwitches': { [plugin!.id]: 'off' } })
  const { lock, settings } = lockable(APP_FILES.settingValues, 'read')
  const seen = settings.all().pluginSwitches
  expect(seen).toEqual({ '*': 'off' })
  lock.isBusy = 'no'
  choose(settings, { key: 'pluginSwitches', value: { ...seen, meins: 'on' } })
  const switches = profile.start().get('pluginSwitches')
  expect(switches).toEqual({ [plugin!.id]: 'off', meins: 'on' })
  expect(isSwitchedOff(plugin!.id, corePlugins, switches)).toBe(true)
})

it('settings.json vor dem Umzug gesperrt: Ein an- und wieder abgeschalteter Schalter bleibt aus', () => {
  profile.write('settings.json', { mcpEndpointAutoStart: true, pluginSwitches: { u: 'on' } })
  const { lock, settings } = lockable(APP_FILES.settings, 'read')
  const seen = settings.all().pluginSwitches
  for (const value of [true, false]) choose(settings, { key: 'mcpEndpointAutoStart', value })
  for (const u of ['on', 'off']) choose(settings, { key: 'pluginSwitches', value: { ...seen, u } })
  lock.isBusy = 'no'
  void settings.shutdown()
  const next = profile.start()
  expect(next.get('mcpEndpointAutoStart')).toBe(false)
  expect(next.get('pluginSwitches')).toEqual({ u: 'off' })
})

describe('Ein anderer Prozess speicherte inzwischen etwas zum selben Eintrag', () => {
  const FILES = {
    mcpServerInbox: APP_FILES.settingValues,
    pluginSwitches: APP_FILES.settingValues,
    markdownImageAccess: APP_FILES.folderSettings
  }
  type Key = keyof typeof FILES
  const inA = (value: object) => ({ [a]: value })

  /** Hier wartet `mine`; der andere Prozess speichert nacheinander `theirs`, dann endet die Sperre. */
  async function race(key: Key, before: unknown, mine: unknown, ...theirs: unknown[]): Promise<unknown> {
    const other = profile.start()
    choose(other, { key, value: before })
    const { lock, settings } = lockable(FILES[key])
    settings.all()
    lock.isBusy = 'write'
    choose(settings, { key, value: mine })
    for (const value of theirs) {
      choose(other, { key, value })
      settings.get(key)
    }
    lock.isBusy = 'no'
    const now = settings.get(key)
    await Promise.resolve()
    void settings.shutdown()
    expect(settings.isSaved(key)).toBe(true)
    const stored = profile.start().get(key)
    expect(now).toEqual(stored)
    return stored
  }

  it.each<[Key, unknown, unknown, unknown[]]>([
    ['mcpServerInbox', false, true, [true, false]],
    ['pluginSwitches', {}, { u: 'on' }, [{ u: 'off' }]],
    ['markdownImageAccess', inA({}), inA({ h: 'allow' }), [inA({ h: 'block' })]]
  ])('%s: Eine wartende Erlaubnis hebt die spätere Sperre nicht auf', async (key, before, mine, theirs) => {
    expect(await race(key, before, mine, ...theirs)).toEqual(theirs.at(-1))
  })

  it.each<[Key, unknown, unknown, unknown]>([
    ['mcpServerInbox', true, false, true],
    ['pluginSwitches', {}, { u: 'off' }, { u: 'on' }],
    ['markdownImageAccess', inA({}), inA({ h: 'block' }), inA({ h: 'allow' })]
  ])('%s: Eine wartende Sperre kommt über die spätere Erlaubnis', async (key, before, mine, theirs) => {
    expect(await race(key, before, mine, theirs)).toEqual(mine)
  })

  it('ein wartendes Entfernen löscht keine Sperre, die inzwischen dort steht', async () => {
    const block = inA({ h: 'block' })
    expect(await race('markdownImageAccess', inA({ h: 'allow' }), inA({}), block)).toEqual(block)
  })

  it('was der andere nicht berührte, holt die Wahl weiter nach', async () => {
    const mine = inA({ h: 'allow', y: 'allow' })
    const stored = await race('markdownImageAccess', inA({}), mine, inA({ h: 'block' }))
    expect(stored).toEqual(inA({ h: 'block', y: 'allow' }))
  })

  it('ein wartendes „Beenden“ eines Zugriffs löscht kein „Aus“, das inzwischen dort steht', () => {
    const at = (level?: 'see' | 'off') => ({ [a]: level ? { 'agent:codex': level } : {} })
    const other = profile.start()
    other.setAtGate('agentApiAccess', at('see'))
    const { lock, settings } = lockable(APP_FILES.folderSettings)
    settings.all()
    lock.isBusy = 'write'
    settings.setAtGate('agentApiAccess', at())
    other.setAtGate('agentApiAccess', at('off'))
    lock.isBusy = 'no'
    void settings.shutdown()
    expect(profile.start().get('agentApiAccess')).toEqual(at('off'))
  })
})

it('lesbar, aber nicht zu schreiben: Minimap versucht es nicht bei jedem Lesen, und beim Beenden zuletzt', async () => {
  const { lock, settings } = lockable(APP_FILES.settingValues)
  lock.isBusy = 'write'
  choose(settings, { key: 'mcpServerMinimap', value: false })
  profile.log.error.mockClear()
  for (let round = 0; round < 5; round += 1) {
    expect(settings.get('mcpServerMinimap')).toBe(false)
    await Promise.resolve()
  }
  expect(profile.log.error).not.toHaveBeenCalled()
  lock.isBusy = 'no'
  void settings.shutdown()
  expect(profile.start().get('mcpServerMinimap')).toBe(false)
})
