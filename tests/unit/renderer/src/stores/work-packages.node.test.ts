import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, expect, it } from 'vitest'
import { fakeApi } from '../../../api-module'
import type { FakeApi } from '../../../fake-api'
import { contract } from '@src/shared/contract'
import { entryPath } from '@src/shared/brands'
import { useWorkPackagesStore } from '@src/renderer/src/stores/work-packages'
import { packageGroups, selectionState } from '@src/renderer/src/workflow/work-package'

const a = entryPath('.scratch/a/issues/01-test.md')
const b = entryPath('.scratch/b/issues/02-test.md')
const id = '7d444840-9dc0-41e8-a0e4-6c3b2b4b6f11'
const projectId = '0c1a5f2e-62d6-4f7b-9a26-0e0f7a6f5e11'
const path = '/repo.worktrees/package-test'
const title = 'Test'
const context = { id, projectId, title, revision: 1, created: 1, updated: 1, entries: [], conflicts: [] }
const link = { kind: 'ticket' as const, ref: a, id, status: 'current' as const, here: true, created: 1 }
let api: FakeApi
beforeEach(() => {
  api = fakeApi()
  setActivePinia(createPinia())
  api.answer(contract.newSession.packageWorktree, () => ({ ok: true, path }))
  api.answer(contract.workContexts.list, () => ({ value: [{ ...context, purpose: 'package', state: 'active' }] }))
  api.answer(contract.workContexts.create, () => ({ value: context }))
  api.answer(contract.workContexts.assign, () => ({ value: true }))
  api.answer(contract.workContexts.assignments, () => ({
    value: [
      { contextId: id, checkoutId: projectId, title, path, state: 'active', status: 'present', created: 1, here: false }
    ]
  }))
  api.answer(contract.workContexts.links, () => ({ value: [] }))
  api.answer(contract.workContexts.link, ({ link: input }) => ({ value: { ...link, ...input } }))
})

it('fasst die offenen Tickets eines Epics zusammen und hält die Auswahl bei späteren Zugängen fest', () => {
  const feature = { id: 'a', title, epic: 'e', sunset: false }
  const ticket = { path: a, feature: 'a', title, number: '01', status: 'open' }
  const groups = packageGroups(
    [feature, { ...feature, id: 'b' }],
    [
      ticket,
      { ...ticket, status: 'resolved' },
      { ...ticket, status: 'archived' },
      { ...ticket, feature: 'b', path: b }
    ],
    []
  )
  expect(groups.map((group) => group.tickets.map((item) => item.path))).toEqual([[a, b]])
  expect(
    selectionState(
      groups.flatMap((group) => group.tickets),
      new Set([a])
    )
  ).toEqual({ checked: false, indeterminate: true })
})

it('legt bei überlappender Auswahl einen Worktree und einen Stand mit eindeutigen Ticketverweisen an', async () => {
  expect(await useWorkPackagesStore().save(title, '', [a, a, b])).toBe(true)
  expect(api.newSession.packageWorktree).toHaveBeenCalledWith({ title })
  expect(api.workContexts.create).toHaveBeenCalledTimes(1)
  expect(api.workContexts.assign).toHaveBeenCalledWith({ id, path })
  expect(api.workContexts.link).toHaveBeenCalledTimes(2)
})

it('ergänzt ausschließlich fehlende Tickets ohne weiteren Stand oder Worktree', async () => {
  api.answer(contract.workContexts.links, () => ({ value: [link] }))
  expect(await useWorkPackagesStore().save('', id, [a, b])).toBe(true)
  expect(api.workContexts.link).toHaveBeenCalledExactlyOnceWith({ id, link: { kind: 'ticket', ref: b } })
  expect(api.newSession.packageWorktree).not.toHaveBeenCalled()
  expect(api.workContexts.create).not.toHaveBeenCalled()
})

it('verwendet nach fehlgeschlagener Zuordnung die angelegte Kopie weiter', async () => {
  const store = useWorkPackagesStore()
  api.answer(contract.workContexts.assign, () => ({ reason: 'busy' }))
  expect(await store.save(title, '', [a])).toBe(false)
  api.answer(contract.workContexts.assign, () => ({ value: true }))
  expect(await store.save(title, '', [a])).toBe(true)
  expect(api.newSession.packageWorktree).toHaveBeenCalledTimes(1)
  expect(api.workContexts.create).toHaveBeenCalledTimes(1)
})
