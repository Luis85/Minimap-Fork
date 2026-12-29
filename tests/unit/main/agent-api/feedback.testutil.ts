/** Rückmeldungen über den echten Profilspeicher in einem eigenen Ordner je Test. */
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { onTestFinished, vi } from 'vitest'
import { createAppData } from '@src/main/adapters/app-data'
import { jsonProfile } from '@src/main/adapters/app-data/profile'
import { APP_FILES } from '@src/main/ports/app-data'
import type { FeedbackFields } from '@src/shared/feedback'

export const fields: FeedbackFields = {
  kind: 'problem',
  title: 'Rückmeldung',
  description: 'Erste Fassung',
  steps: 'Öffnen',
  includeVersion: true,
  includeSystem: false
}

export const author = { id: 8, login: 'example' }
export const post = { title: fields.title, body: fields.description, author }
export const issue = { number: 42, url: 'https://github.com/MichaelKayos/Minimap/issues/42' }

export function feedbackProfile() {
  const folder = mkdtempSync(join(tmpdir(), 'minimap-feedback-'))
  onTestFinished(() => rmSync(folder, { recursive: true, force: true, maxRetries: 3 }))
  const path = join(folder, APP_FILES.feedbackDrafts)
  const open = () =>
    jsonProfile(
      createAppData((name) => join(folder, name)),
      { error: vi.fn() },
      'posix'
    ).feedbackDrafts
  return { path, open }
}

export function valueOf<T>(result: { value: T } | { reason: string }): T {
  if ('reason' in result) throw new Error(result.reason)
  return result.value
}
