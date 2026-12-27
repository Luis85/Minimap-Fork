/**
 * Eine Wahl, die sich nicht speichern ließ (app-rahmen/133): Sie gilt überall, bis sie gespeichert ist, kommt dann über das,
 * was die Datei sagt, und nichts, was sie nicht betraf, geht dabei verloren. An Profilen auf der Platte.
 */
import { beforeEach, describe, expect, it } from 'vitest'
import { APP_FILES, type AppData } from '@src/main/ports/app-data'
import { absolutePath } from '@src/shared/brands'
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
  const [plugin] = corePlugins.filter(({ id }) => id === 'git-control-center')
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
