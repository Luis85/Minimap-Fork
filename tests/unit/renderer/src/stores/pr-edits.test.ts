/** Eine alte Speicherzusage darf nach einem Ordnerwechsel nur den dazugehörigen Entwurf fortschreiben. */
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, expect, it } from 'vitest'
import type { PullRequest } from '@src/shared/pull-requests'
import { usePrEdits } from '@src/renderer/src/composables/use-pr-edits'
import { useEnvironmentStore } from '@src/renderer/src/stores/environment'
import { usePrEditsStore } from '@src/renderer/src/stores/pr-edits'
import { usePullRequestsStore } from '@src/renderer/src/stores/pull-requests'
import { deferred } from '@tests/support/deferred'

const record: PullRequest = {
  ...{ id: 'pr-csv', title: 'CSV', description: 'Export', stage: 'design', branch: 'csv', base: 'main' },
  ...{ assignees: [], worktree: null, contextId: null, platform: null, merged: false, closed: false },
  ...{ blockers: [], tickets: [], favorite: false, approval: null, local: true, notes: [] }
}
const fields = ['description'] as const
const edit = (description: string) => ({
  kind: 'edit' as const,
  id: record.id,
  title: record.title,
  description,
  tickets: []
})
function folder(name: string) {
  useEnvironmentStore().environment = { name, path: '/' + name }
}
beforeEach(() => {
  setActivePinia(createPinia())
  folder('A')
  usePrEditsStore().open(record, fields)
})

it.each(['erste', 'zweite'])('ordnet nach Rückkehr die Antworten zu, zuerst die %s', (first) => {
  const drafts = usePrEditsStore()
  drafts.input(record, 'description', 'Eins')
  const one = drafts.beginSave(record.id, fields, edit('Eins'))
  folder('B')
  folder('A')
  drafts.input(record, 'description', 'Zwei')
  const two = drafts.beginSave(record.id, fields, edit('Zwei'))
  drafts.input(record, 'description', 'Drei')
  if (first === 'erste') {
    expect(one()).toBe(true)
    expect(drafts.editsOf(record.id).description).toMatchObject({ from: 'Eins', to: 'Drei' })
  }
  expect(two()).toBe(true)
  if (first === 'zweite') expect(one()).toBe(false)
  expect(drafts.editsOf(record.id).description).toMatchObject({ from: 'Zwei', to: 'Drei' })
})

it('beachtet eine jüngere Wahl bei einer verspäteten Zusage', () => {
  const drafts = usePrEditsStore()
  drafts.input(record, 'description', 'Eins')
  const done = drafts.beginSave(record.id, fields, edit('Eins'))
  drafts.input(record, 'description', 'Entwurf')
  drafts.keep(record.id, 'description', 'Neu')
  expect(done()).toBe(false)
  expect(drafts.editsOf(record.id).description).toMatchObject({ from: 'Neu', to: 'Entwurf' })
})

it('bucht die Zusage in A, ohne nach der Rückkehr das Formular zu schließen', async () => {
  const ack = deferred<boolean>()
  const requests = usePullRequestsStore()
  const form = usePrEdits(
    () => record,
    () => ack.promise
  )
  form.input('description', 'Eins')
  const saving = form.save(fields, edit('Eins'), null)
  folder('B')
  folder('A')
  requests.snapshot = {
    items: [{ ...record, description: 'Eins' }],
    revision: 2,
    syncedAt: null,
    invalid: 0,
    login: 'Kim'
  }
  ack.resolve(true)
  expect(await saving).toBe(false)
  expect(usePrEditsStore().editsOf(record.id).description).toMatchObject({ from: 'Eins', to: 'Eins' })
})

it.each(['keep', 'take'] as const)('bestätigt trotz späterer Wahl (%s) nur die noch passenden Felder', (choice) => {
  const drafts = usePrEditsStore()
  drafts.open(record, ['title'])
  drafts.input(record, 'title', 'Titel 1')
  drafts.input(record, 'description', 'Eins')
  const done = drafts.beginSave(record.id, ['title', 'description'], { ...edit('Eins'), title: 'Titel 1' })
  folder('B')
  folder('A')
  drafts.input(record, 'title', 'Titel 2')
  drafts.input(record, 'description', 'Mein Entwurf')
  drafts[choice](record.id, 'description', 'Fremd')
  const chosen = drafts.editsOf(record.id).description
  expect(chosen).toMatchObject({ from: 'Fremd', to: choice === 'take' ? 'Fremd' : 'Mein Entwurf' })
  expect(done()).toBe(false)
  const current = drafts.editsOf(record.id)
  expect(current.description).toBe(chosen)
  expect(current.title).toMatchObject({ from: 'Titel 1', to: 'Titel 2' })
})
