/**
 * Die Dialoge des Kerns ohne Fenster (agenten-zugriff/32): ungesehen geht keiner auf, und die Antwort stimmt nie zu.
 */
import { expect, it, vi } from 'vitest'
import { absolutePath } from '@src/shared/brands'
import { processLanguage, useLanguage } from '@src/shared/i18n/current'
import { confirmLogout, uncaughtDialog, unseenDialogs } from '@src/main/app/unseen-dialog'
import type { DialogHost } from '@src/main/ports/host-dialog'
import type { WindowConnection } from '@src/main/ports/connection'
import { fakeSystemHost } from '@tests/unit/fake-system-host'

const page = {} as WindowConnection
const filter = { name: 'Text', extensions: ['txt'] }
const saving = { suggestedName: 'a', extension: 'csv' }

function setup(visible = false) {
  const real = {
    ...fakeSystemHost().dialog,
    chooseImport: vi.fn<NonNullable<DialogHost['chooseImport']>>(async () => ['/x']),
    chooseExecutable: vi.fn<NonNullable<DialogHost['chooseExecutable']>>(async () => '/x')
  }
  real.message.mockResolvedValue(2)
  real.chooseFolder.mockResolvedValue('/x')
  real.chooseSaveFile.mockResolvedValue('/x')
  real.chooseFile.mockResolvedValue(absolutePath('/x'))
  const log = { warn: vi.fn() }
  const window = { visible }
  return { real, log, window, dialog: unseenDialogs(real, () => window.visible, log) }
}

it.each([
  ['dem Knopf „Abbrechen“', { buttons: ['Ja', 'Nein'], cancelId: 1 }, 1],
  ['auch wenn er zuerst steht', { buttons: ['Abbrechen', 'Löschen'], cancelId: 0 }, 0],
  ['ohne „Abbrechen“ keinem von mehreren', { buttons: ['Löschen', 'Behalten'] }, -1],
  ['bei einer Meldung mit einem Knopf diesem', { buttons: ['OK'] }, 0],
  ['bei einer Meldung ohne Knöpfe dem einen', {}, 0]
])('beantwortet eine Frage mit %s', async (_name, rest, answer) => {
  const { dialog, real, log } = setup()
  expect(await dialog.message(null, { kind: 'question', message: 'geheim', ...rest })).toBe(answer)
  expect(real.message).not.toHaveBeenCalled()
  expect(log.warn).toHaveBeenCalledExactlyOnceWith('dialog.unseen', { dialog: 'question' })
})

it('wählt keinen Ort und meldet keinen Fehler im Dialog; geschrieben wird weiter', async () => {
  const { dialog, real, log } = setup()
  expect(await dialog.chooseFolder(null)).toBeNull()
  expect(await dialog.chooseFile(null, filter)).toBeNull()
  expect(await dialog.chooseSaveFile(null, saving)).toBeNull()
  expect(await dialog.chooseImport?.(page, true)).toEqual([])
  expect(await dialog.chooseExecutable?.(page)).toBeNull()
  dialog.fatal('Titel', 'Text')
  expect(await dialog.writeChosenFile('/x', 'a')).toEqual({ ok: true })
  for (const method of ['chooseFolder', 'chooseFile', 'chooseSaveFile', 'chooseImport', 'chooseExecutable', 'fatal'])
    expect(real[method as keyof typeof real], method).not.toHaveBeenCalled()
  expect(log.warn).toHaveBeenCalledTimes(6)
})

it('ist ein Fenster zu sehen, bleibt alles wie bisher; es zählt der Augenblick der Frage', async () => {
  const { dialog, real, log, window } = setup()
  window.visible = true
  expect(await dialog.message(page, { kind: 'info', message: 'a' })).toBe(2)
  expect(await dialog.chooseFolder(page, { hidden: true })).toBe('/x')
  expect(real.chooseFolder).toHaveBeenCalledWith(page, { hidden: true })
  expect(await dialog.chooseFile(page, filter)).toBe('/x')
  expect(await dialog.chooseSaveFile(page, saving)).toBe('/x')
  expect(await dialog.chooseImport?.(page, false)).toEqual(['/x'])
  expect(await dialog.chooseExecutable?.(page)).toBe('/x')
  dialog.fatal('Titel', 'Text')
  expect(real.fatal).toHaveBeenCalledWith('Titel', 'Text')
  expect(log.warn).not.toHaveBeenCalled()
})

it('erfindet keinen Dialog, den die Hülle nicht hat', () => {
  const dialog = unseenDialogs(fakeSystemHost().dialog, () => false, { warn: vi.fn() })
  expect(dialog).not.toHaveProperty('chooseImport')
  expect(dialog).not.toHaveProperty('chooseExecutable')
})

it('zeigt eine nicht abgefangene Ausnahme über dieselbe Naht statt über Electron, bis zum Abbau', () => {
  const fatal = vi.fn()
  const before = process.listeners('uncaughtException')
  const watching = uncaughtDialog(process, { fatal })
  const [added] = process.listeners('uncaughtException').filter((listener) => !before.includes(listener))
  added?.(new Error('kaputt'), 'uncaughtException')
  expect(fatal).toHaveBeenCalledWith(expect.any(String), expect.stringContaining('kaputt'))
  watching.dispose()
  expect(process.listeners('uncaughtException')).toEqual(before)
})

it.each([
  ['de', 'eine Session läuft', 'Minimap beenden'],
  ['en', 'a session is running', 'Quit Minimap']
] as const)('Abmelden am Mac ohne Fenster nennt Grund und Wahl (%s)', async (lang, reason, quit) => {
  const was = processLanguage()
  try {
    useLanguage(lang)
    const { real } = setup()
    real.message.mockResolvedValue(0)
    expect(await confirmLogout(real, { error: vi.fn() })('session-running')).toBe(false)
    expect(real.message).toHaveBeenCalledWith(
      null,
      expect.objectContaining({
        message: expect.stringContaining(reason),
        defaultId: 0,
        cancelId: 0,
        buttons: [expect.any(String), quit]
      })
    )
  } finally {
    useLanguage(was)
  }
})

it('scheitert der Hinweis beim Abmelden, bleibt die Arbeit erhalten', async () => {
  const { real } = setup()
  const error = new Error('Dialog fehlt')
  real.message.mockRejectedValue(error)
  const log = { error: vi.fn() }
  expect(await confirmLogout(real, log)('unsaved-changes')).toBe(false)
  expect(log.error).toHaveBeenCalledWith('serve.logout', error)
})
