/** „Dateien mit Zugangsdaten“ in den Einstellungen (agenten-zugriff/73, E331): pflegen, prüfen, wiederherstellen. */
import { flushPromises } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { mountWithApp } from '@tests/unit/mount'
import { createFakeApi } from '@tests/unit/fake-api'
import SettingsCredentialFiles from '@src/renderer/src/components/settings/SettingsCredentialFiles.vue'
import { useSettingsStore } from '@src/renderer/src/stores/settings'
import { contract } from '@src/shared/contract'
import { CREDENTIAL_FILES, credentialFilesDefault, type CredentialFiles } from '@src/shared/credential-files'
import { settingDefaults } from '@src/shared/settings'

let mounted: { unmount(): void } | undefined
afterEach(() => mounted?.unmount())

async function shown(credentialFiles: CredentialFiles = credentialFilesDefault(), isUnreadable = false) {
  const api = createFakeApi()
  api.answer(contract.settings.all, () => ({ ...settingDefaults(), credentialFiles }) as never)
  api.answer(contract.settings.standing, () => ({
    unreadable: isUnreadable ? [{ key: 'credentialFiles' as const }] : [],
    secrets: { moved: true as const }
  }))
  const { wrapper } = mountWithApp(SettingsCredentialFiles, { api, language: 'de', attach: true })
  mounted = wrapper
  useSettingsStore().follow()
  await flushPromises()
  const values = (list: string) =>
    wrapper.findAll<HTMLInputElement>(`input[name^="credential-${list}-"]`).map(({ element }) => element.value)
  const field = (list: string, index: number) =>
    wrapper.get<HTMLInputElement>(`input[name="credential-${list}-${index}"]`)
  const stored = () => useSettingsStore().values.credentialFiles
  const restore = () => wrapper.get<HTMLButtonElement>('h2 button')
  return { wrapper, api, values, field, stored, restore, state: () => wrapper.get('h2 .state').text() }
}

it('zeigt die Vorgabe und dass sie gilt; je Liste ein leeres Feld für Neues', async () => {
  const { values, state, restore, wrapper } = await shown()
  expect(values('patterns')).toEqual([...CREDENTIAL_FILES.patterns, ''])
  expect(values('exceptions')).toEqual([...CREDENTIAL_FILES.exceptions, ''])
  expect(state()).toBe('Vorgabe')
  expect(restore().element.disabled).toBe(true)
  expect(wrapper.find('.credential-preset').exists()).toBe(false)
})

it('ergänzt, ändert und entfernt je Liste, sofort gespeichert; die andere bleibt', async () => {
  const { field, stored, state, wrapper, values } = await shown({ patterns: ['.env', '*.pem'], exceptions: ['a.pem'] })
  await field('patterns', 2).setValue(' *.geheim ')
  await field('patterns', 2).trigger('change')
  expect(stored()).toEqual({ patterns: ['.env', '*.pem', '*.geheim'], exceptions: ['a.pem'] })
  expect(values('patterns')).toEqual(['.env', '*.pem', '*.geheim', ''])
  await field('patterns', 1).setValue('*.kdbx')
  await field('patterns', 1).trigger('change')
  await wrapper.get('button[aria-label=".env entfernen"]').trigger('click')
  expect(stored().patterns).toEqual(['*.kdbx', '*.geheim'])
  await field('exceptions', 1).setValue('b.kdbx')
  await field('exceptions', 1).trigger('change')
  expect(stored()).toEqual({ patterns: ['*.kdbx', '*.geheim'], exceptions: ['a.pem', 'b.kdbx'] })
  expect(state()).toBe('Angepasst')
})

describe('mehrere Muster nacheinander', () => {
  /** Tippt in das Feld mit dem Fokus und schließt mit der Eingabetaste ab: erst `change`, dann das Absenden. */
  async function typed(text: string) {
    const input = document.activeElement as HTMLInputElement
    input.value = text
    input.dispatchEvent(new Event('input', { bubbles: true }))
    input.dispatchEvent(new Event('change', { bubbles: true }))
    input.form?.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
    await flushPromises()
  }

  it('jedes wird ein eigener Eintrag, und der Fokus bleibt im leeren Feld', async () => {
    const { field, stored, values } = await shown({ patterns: ['.env'], exceptions: [] })
    field('patterns', 1).element.focus()
    await typed('eins/')
    await typed('zwei/')
    expect(stored().patterns).toEqual(['.env', 'eins/', 'zwei/'])
    expect(values('patterns')).toEqual(['.env', 'eins/', 'zwei/', ''])
    expect(document.activeElement).toBe(field('patterns', 3).element)
  })

  it('nach Tab oder Klick auf „Hinzufügen“ bleibt der Fokus auf dem Knopf', async () => {
    const { field, wrapper } = await shown({ patterns: ['.env'], exceptions: [] })
    const add = wrapper.get<HTMLButtonElement>('button[type=submit]')
    expect(add.attributes('aria-disabled')).toBe('true')
    field('patterns', 1).element.value = 'eins/'
    await field('patterns', 1).trigger('input')
    expect(add.attributes('aria-disabled')).toBeUndefined()
    add.element.focus()
    await field('patterns', 1).trigger('change')
    expect(document.activeElement).toBe(add.element)
  })

  it('ein Doppelklick auf „Hinzufügen“ trägt ein und entfernt nicht gleich wieder', async () => {
    const { field, stored, wrapper } = await shown({ patterns: ['.env'], exceptions: [] })
    const remove = (name: string) => wrapper.get(`button[aria-label="${name} entfernen"]`)
    await field('patterns', 1).setValue('eins/')
    await field('patterns', 1).trigger('change')
    await remove('eins/').trigger('click', { detail: 2 })
    await remove('eins/').trigger('click', { detail: 3 })
    expect(stored().patterns).toEqual(['.env', 'eins/'])
    // Wer schnell hintereinander entfernt, meint jeden Klick.
    await remove('eins/').trigger('click', { detail: 1 })
    await remove('.env').trigger('click', { detail: 2 })
    expect(stored().patterns).toEqual([])
  })
})

it.each([
  ['/etc/geheim', 'Nur ein Pfad ab dem Projektordner'],
  ['../secrets/', 'Kein „.“ oder „..“ als Ordner'],
  ['app//secrets', 'Zwei Schrägstriche hintereinander'],
  ['*', 'Trifft jede Datei'],
  ['.env:x', 'Kein Doppelpunkt'],
  ['a.', 'Kein Leerzeichen am Rand, kein Punkt am Ende'],
  [
    '**/secrets/',
    '„**“ gilt nicht für jede Tiefe. Ein Name allein gilt in jedem Ordner, ein Ordner braucht je Ebene ein Muster, etwa „*/secrets/“'
  ],
  ['.env', 'Steht schon in der Liste']
])('%s nennt seinen Grund und wird nicht gespeichert', async (pattern, word) => {
  const { field, stored, wrapper, api } = await shown()
  const index = CREDENTIAL_FILES.patterns.length
  await field('patterns', index).setValue(pattern)
  await field('patterns', index).trigger('change')
  expect(api.settings.set).not.toHaveBeenCalled()
  expect(stored()).toEqual(credentialFilesDefault())
  expect(field('patterns', index).element.value).toBe(pattern)
  expect(field('patterns', index).attributes('aria-invalid')).toBe('true')
  expect(wrapper.get('.credential-name .state.error').text()).toBe(word)
})

it('ein geleertes Muster bleibt gespeichert und sagt, dass etwas fehlt', async () => {
  const { field, stored, wrapper } = await shown()
  await field('patterns', 0).setValue('')
  await field('patterns', 0).trigger('change')
  expect(stored()).toEqual(credentialFilesDefault())
  expect(wrapper.get('.credential-name .state.error').text()).toBe('Fehlt')
})

it('ein schon gespeichertes `**` nennt seinen Grund, gilt weiter und hält andere Änderungen nicht auf', async () => {
  const { field, stored, wrapper } = await shown({ patterns: ['**/secrets/', '.env'], exceptions: [] })
  expect(wrapper.findAll('.credential-name .state.error').map((one) => one.text())).toEqual([
    '„**“ gilt nicht für jede Tiefe. Ein Name allein gilt in jedem Ordner, ein Ordner braucht je Ebene ein Muster, etwa „*/secrets/“'
  ])
  await field('patterns', 2).setValue('*.pem')
  await field('patterns', 2).trigger('change')
  expect(stored().patterns).toEqual(['**/secrets/', '.env', '*.pem'])
  await field('patterns', 0).setValue('*/secrets/')
  await field('patterns', 0).trigger('change')
  expect(stored().patterns).toEqual(['*/secrets/', '.env', '*.pem'])
  expect(wrapper.find('.credential-name .state.error').exists()).toBe(false)
})

it('nimmt auch Ordner und Pfade; die Hilfe nennt je ein Beispiel', async () => {
  const { field, stored, wrapper } = await shown({ patterns: ['secrets/'], exceptions: [] })
  expect(wrapper.get('p.settings-line').text()).toBe(
    'Ein Name wie „.env“ gilt in jedem Ordner. Ein Ordner wie „secrets/“ gilt ab dem Projektordner und sperrt alles darin. „*“ steht für einen Teil eines Namens oder einen Ordner. Tiefere Ordner brauchen je Ebene ein Muster, etwa „*/secrets/“.'
  )
  await field('patterns', 1).setValue('secrets\\')
  await field('patterns', 1).trigger('change')
  expect(wrapper.get('.credential-name .state.error').text()).toBe('Steht schon in der Liste')
  await field('patterns', 1).setValue('.aws/credentials')
  await field('patterns', 1).trigger('change')
  await field('exceptions', 0).setValue('secrets/beispiel.json')
  await field('exceptions', 0).trigger('change')
  expect(stored()).toEqual({ patterns: ['secrets/', '.aws/credentials'], exceptions: ['secrets/beispiel.json'] })
})

describe('Vorgabe wiederherstellen', () => {
  it('steht neben der Abweichung und setzt beide Listen mit einem Klick zurück', async () => {
    const { stored, restore, state, wrapper } = await shown({ patterns: ['x'], exceptions: [] })
    expect(wrapper.findAll('.credential-preset').map((one) => one.text())).toEqual([
      `Vorgabe: ${CREDENTIAL_FILES.patterns.join(', ')}`,
      `Vorgabe: ${CREDENTIAL_FILES.exceptions.join(', ')}`
    ])
    await restore().trigger('click')
    expect(stored()).toEqual(credentialFilesDefault())
    expect(state()).toBe('Vorgabe')
  })

  it('ist die Liste unlesbar, steht das als Wort da, und der Klick speichert sie neu', async () => {
    const { wrapper, restore, api } = await shown(credentialFilesDefault(), true)
    expect(wrapper.get('.state.error[role=status]').text()).toBe('Nicht lesbar · Vorgabe gilt')
    expect(restore().element.disabled).toBe(false)
    await restore().trigger('click')
    expect(api.settings.set).toHaveBeenCalledWith({ key: 'credentialFiles', value: credentialFilesDefault() })
  })
})
