import { jsonProviderProfile } from '@src/main/adapters/app-data/provider-profile'
import { memoryAppData } from '@tests/fakes/app-data'
import { describe, it, expect, vi } from 'vitest'
import { parse, safeParse } from 'valibot'
import { providers } from '@src/shared/contract/providers'
import { providerTarget } from '@src/shared/sessions/provider-target'
import { createProviderPreferences } from '@src/main/providers'
import { APP_FILES } from '@src/main/ports/app-data'
import { absolutePath } from '@src/shared/brands'

const root = absolutePath('/a')
const chat = parse(providerTarget, { instanceId: 'codex', kind: 'native' })
const direct = parse(providerTarget, { instanceId: 'codex', kind: 'terminal' })
const primary = parse(providerTarget, { instanceId: 'claude', kind: 'terminal' })
const baseline = { primary, folder: null, policy: null, remember: false, direct: false, disabled: [] }
const initial = { ...baseline, expected: baseline, confirm: false }
function setup() {
  const { appData, files: saved } = memoryAppData()
  // Die Programmsuche im Speicher (cli-aufrufe/07): ein gewählter Pfad oder automatisch.
  let chosen: string | undefined
  const program = {
    chosen: () => chosen,
    locate: vi.fn(async () => ({ file: chosen ?? '/auto/codex' })),
    choose: vi.fn(async (file: string) => {
      if (file.endsWith('.cmd')) return { reason: 'program-incompatible' as const }
      chosen = file
      return { file }
    }),
    reset: vi.fn(async () => {
      chosen = undefined
      return { saved: true as const }
    })
  }
  const preferences = createProviderPreferences(
    jsonProviderProfile(appData),
    () => primary,
    () => [primary, direct, chat, extra],
    program
  )
  return { preferences, saved, program }
}
const extra = parse(providerTarget, { instanceId: 'extra', kind: 'terminal' })
describe('Lokale Anbietereinstellungen', () => {
  it.each(['io', 'corrupt', 'unsupported-version'] as const)(
    'sperrt bei %s den Zugriff und schreibt keine Ersatzwerte',
    (reason) => {
      const update = vi.fn()
      const prefs = createProviderPreferences(
        jsonProviderProfile({ readChecked: () => ({ ok: false, reason }), update }),
        () => primary,
        () => [primary]
      )
      expect(prefs.get(root)).toEqual({ reason: 'storage' })
      expect(prefs.active(primary.instanceId)).toBe(false)
      expect(prefs.enabled(primary)).toBe(false)
      expect(prefs.save(root, initial)).toEqual({ reason: 'storage' })
      expect(update).not.toHaveBeenCalled()
    }
  )
  it('lässt einen alten Entwurf im zweiten Fenster keine neuere Sperre überschreiben', () => {
    const { preferences } = setup()
    const first = { ...initial, policy: { trusted: false }, disabled: [chat.instanceId], confirm: true }
    expect(preferences.save(root, first)).toHaveProperty('value')
    expect(preferences.save(root, { ...initial, remember: true, confirm: true })).toEqual({ reason: 'stale' })
    expect(preferences.get(root)).toMatchObject({ value: { policy: { trusted: false }, disabled: [chat.instanceId] } })
    expect(safeParse(providers.savePreferences.input, { ...baseline, confirm: false }).success).toBe(false)
  })
  it('akzeptiert weitere registrierte Ziele ohne eine eigene Liste in den Einstellungen', () => {
    const { preferences } = setup()
    expect(preferences.save(root, { ...initial, primary: extra })).toMatchObject({ value: { primary: extra } })
  })
  it('belässt die alte Vorgabe und sperrt das experimentelle Terminal bis zur Freigabe', () => {
    const { preferences } = setup()
    expect(preferences.get(root)).toMatchObject({ value: { primary, folder: null, remember: false, direct: false } })
    expect(preferences.codexTerminal()).toEqual({ enabled: false })
    expect(preferences.enabled(direct)).toBe(false)
    expect(preferences.save(root, { ...initial, primary: direct })).toEqual({ reason: 'invalid-options' })
    expect(preferences.save(root, { ...initial, direct: true, primary: direct })).toHaveProperty('value')
    expect(preferences.codexTerminal()).toEqual({ enabled: true })
  })
  it('merkt nur bei Zustimmung pro Ordner und verlangt eine Entscheidung beim Deaktivieren', () => {
    const { preferences } = setup()
    expect(preferences.remember(root, chat)).toMatchObject({ value: { last: null } })
    expect(preferences.save(root, { ...initial, remember: true })).toHaveProperty('value')
    expect(preferences.remember(root, chat)).toMatchObject({ value: { last: chat } })
    expect(preferences.get(absolutePath('/b'))).toMatchObject({ value: { last: null } })
    const disable = { ...initial, expected: { ...baseline, remember: true }, disabled: [chat.instanceId] }
    expect(preferences.save(root, disable)).toEqual({ reason: 'confirm-disable' })
    expect(preferences.enabled(chat)).toBe(true)
    expect(preferences.save(root, { ...disable, confirm: true })).toHaveProperty('value')
    expect(preferences.enabled(chat)).toBe(false)
  })
  it('erlaubt keine Programmdatei im Entwurf und übernimmt nur geprüfte lokale Wahlen für neue Starts', async () => {
    const { preferences, program } = setup()
    expect(safeParse(providers.savePreferences.input, { ...initial, file: '/tmp/other' }).success).toBe(false)
    // Die Route nimmt nur die Handlung, nie einen Pfad von der Seite (cli-aufrufe/07).
    expect(safeParse(providers.executable.input, '/tmp/other').success).toBe(false)
    expect(safeParse(providers.executable.input, { action: 'choose', file: '/tmp/other' }).success).toBe(false)
    const dialog = (file: string | null) => async () => file
    expect(await preferences.executable('test', dialog(null), () => true)).toEqual({ value: '/auto/codex' })
    expect(await preferences.executable('choose', dialog('/local/codex'), () => true)).toEqual({
      value: '/local/codex'
    })
    expect(preferences.get(root)).toMatchObject({ value: { file: '/local/codex' } })
    expect(await preferences.executable('test', dialog(null), () => true)).toEqual({ value: '/local/codex' })
    expect(await preferences.executable('choose', dialog('/local/codex.cmd'), () => true)).toEqual({
      reason: 'incompatible'
    })
    expect(await preferences.executable('choose', dialog('relativ/codex'), () => true)).toEqual({
      reason: 'incompatible'
    })
    expect(program.choose).toHaveBeenCalledTimes(2)
    expect(await preferences.executable('reset', dialog(null), () => true)).toEqual({ value: null })
    expect(preferences.get(root)).toMatchObject({ value: { file: null } })
  })
  it('hält bei einem Ordnerwechsel die Auswahl zurück und verweigert beschädigte Vorgaben', async () => {
    const { preferences, saved } = setup()
    expect(
      await preferences.executable(
        'choose',
        async () => '/x',
        () => false
      )
    ).toEqual({ reason: 'canceled' })
    saved.set(APP_FILES.providerSettings, { defaults: { direct: true, command: 'other' } })
    expect(preferences.codexTerminal()).toEqual({ enabled: false })
    expect(preferences.get(root)).toEqual({ reason: 'storage' })
  })
})

it('meldet einen Abbruch zwischen Vorgaben und Ordnerregel und behält die frühere Sperre', () => {
  const { appData } = memoryAppData({ [APP_FILES.providerPolicy]: { [root]: { trusted: false } } })
  const store = jsonProviderProfile(appData)
  const prefs = createProviderPreferences(
    store,
    () => primary,
    () => [primary]
  )
  const write = appData.update
  appData.update = (file, change, options) => {
    if (file !== APP_FILES.providerPolicy) write(file, change, options)
  }
  expect(prefs.save(root, { ...initial, expected: { ...baseline, policy: { trusted: false } } })).toEqual({
    reason: 'storage'
  })
  expect(prefs.get(root)).toMatchObject({ value: { policy: { trusted: false } } })
})
