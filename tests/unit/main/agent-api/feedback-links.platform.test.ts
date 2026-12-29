/** Verweise im Profil erscheinen nur im lokalen Angebot zum manuellen Verschieben. */
import { linkSync, readFileSync, renameSync, rmSync, symlinkSync } from 'node:fs'
import { expect, it, vi } from 'vitest'
import { createAppData } from '@src/main/adapters/app-data'
import { APP_FILES } from '@src/main/ports/app-data'
import { tryFileSymlink } from '@tests/file-symlink'
import { profileFolder } from '@tests/support/profile-folder'
import { first, setup } from './feedback-service.testutil'

it('liest keine gültigen fremden Entwürfe und nennt nur den zu verschiebenden Eintrag', async () => {
  const { service, path, draft, github } = setup()
  const target = path + '.privat'
  const original = readFileSync(path)
  renameSync(path, target)
  function checkLink() {
    expect(service.drafts.list()).toEqual({ reason: 'feedback-corrupt' })
    expect(service.drafts.read(draft.id)).toEqual({ reason: 'feedback-corrupt' })
    expect(service.drafts.save({ fields: draft.fields })).toEqual({ reason: 'feedback-corrupt' })
    expect(service.prepareRestart(first)).toStrictEqual({ value: { kind: 'move', path } })
  }
  linkSync(target, path)
  checkLink()
  rmSync(path)
  expect(readFileSync(target)).toEqual(original)
  if (await tryFileSymlink(target, path)) {
    checkLink()
    expect(readFileSync(target)).toEqual(original)
    rmSync(target)
  } else {
    symlinkSync(path + '.fehlt', path, 'junction')
  }
  checkLink()
  renameSync(path, path + '.verschoben')
  expect(service.drafts.list()).toEqual({ value: [] })
  expect(github.create).not.toHaveBeenCalled()
})

it('protokolliert bei Lesefehlern keine privaten Profilpfade', () => {
  const { file } = profileFolder()
  const path = file(APP_FILES.feedbackDrafts)
  const log = { error: vi.fn(), warn: vi.fn(), debug: vi.fn(), info: vi.fn() }
  const data = createAppData(() => {
    throw new Error(path)
  }, log)
  expect(data.read(APP_FILES.feedbackDrafts)).toEqual({ ok: false, reason: 'io' })
  expect(log.error.mock.calls.flat().map(String).join()).not.toContain(path)
})
