import { describe, expect, it } from 'vitest'
import { workContexts } from '@src/shared/contract/work-contexts'
import type { Page } from '@src/main/ports/page'
import { routeWorkContexts } from '@src/main/ipc/routes/work-contexts'
import { createWorkContexts } from '@src/main/work-contexts'
import type { FactFiles } from '@src/main/work-contexts/checkout-facts'
import { routeHarness } from '@tests/support/route-harness'
import { memoryWorkContextStore } from '@tests/fakes/work-context-store'

/** Zwei Ordner ohne Repository, je ein eigenes Projekt. */
const files: FactFiles = {
  kind: async () => undefined,
  readText: async () => undefined,
  realPath: async (path) => (path.startsWith('/fehlt') ? undefined : path),
  directoryId: async (path) => 'id:' + path
}
const windows = new Map<number, string>([
  [1, '/projekt/a'],
  [2, '/projekt/b'],
  [3, '/fehlt']
])
const page = (id: number) => ({ id }) as Page

const entry = { id: 'c3a1b2d4-5e6f-4a7b-8c9d-0e1f2a3b4c5d', section: 'notes', text: 'eins' }
const edit = (id: string, base: number, text: string) => ({
  id,
  operationId: crypto.randomUUID(),
  base,
  changes: [{ kind: 'edit' as const, id: entry.id, text }]
})

/** Seiten, die Ereignisse sammeln: was jedes Fenster erfährt. */
function harness() {
  const contexts = createWorkContexts(memoryWorkContextStore(), files)
  const sent: { page: number; channel: string; value: unknown }[] = []
  const environmentPages = () =>
    [1, 2].map((id) => ({
      page: {
        id,
        isDestroyed: () => false,
        send: (channel: string, value: unknown) => sent.push({ page: id, channel, value })
      } as unknown as Page
    }))
  const route = routeHarness<Page>((router) =>
    routeWorkContexts(router, contexts, {
      environmentOf: (sender) => {
        const path = windows.get(sender.id)
        return path ? { name: 'x', path } : undefined
      },
      environmentPages
    } as Parameters<typeof routeWorkContexts>[2])
  )
  return Object.assign(route, { sent })
}

describe('Route der Arbeitsstände (M15, Ticket 49)', () => {
  it('liest und schreibt nur im Projekt des Fensters', async () => {
    const route = harness()
    const made = await route.call(
      workContexts.create,
      { operationId: crypto.randomUUID(), title: 'Stand', entries: [entry] },
      page(1)
    )
    if (!('value' in made)) throw new Error('nicht angelegt')
    const { id } = made.value
    expect(await route.call(workContexts.read, { id }, page(1))).toEqual(made)
    expect(await route.call(workContexts.read, { id }, page(2))).toEqual({ reason: 'not-found' })
    expect(await route.call(workContexts.update, edit(id, 1, 'fremd'), page(2))).toEqual({ reason: 'not-found' })
    expect(await route.call(workContexts.update, edit(id, 1, 'zwei'), page(1))).toMatchObject({
      value: { revision: 2, entries: [{ text: 'zwei' }] }
    })
    // Ein Fenster schreibt als Nutzer, ohne Quellsession; erst danach erfahren alle Fenster die Revision.
    expect(await route.call(workContexts.history, { id }, page(1))).toEqual({
      value: [1, 2].map((revision) => ({
        revision,
        generation: expect.any(Number),
        origin: 'user',
        operationId: expect.any(String),
        created: expect.any(Number)
      }))
    })
    expect(route.sent.filter(({ value }) => (value as { revision: number }).revision === 2)).toEqual(
      [1, 2].map((target) => ({ page: target, channel: 'work-contexts.changed', value: { id, revision: 2 } }))
    )
    expect(await route.call(workContexts.revision, { id, revision: 1 }, page(1))).toMatchObject({
      value: { entries: [entry] }
    })
    const draft = { id: crypto.randomUUID(), base: 2, operationId: crypto.randomUUID(), changes: [] }
    expect(await route.call(workContexts.saveDraft, { id, draft }, page(1))).toMatchObject({ value: draft })
    expect(await route.call(workContexts.drafts, { id }, page(2))).toEqual({ reason: 'not-found' })
    expect(await route.call(workContexts.drafts, { id }, page(1))).toMatchObject({ value: [draft] })
    expect(await route.call(workContexts.discardDraft, { id, draftId: draft.id }, page(1))).toEqual({ value: true })
    expect(await route.call(workContexts.list, undefined, page(1))).toMatchObject({ value: [{ id, revision: 2 }] })
    expect(await route.call(workContexts.list, undefined, page(2))).toEqual({ value: [] })
  })
  it('meldet Fenster ohne Ordner, fehlende Ordner und ungültige Titel mit Grund', async () => {
    const route = harness()
    expect(await route.call(workContexts.list, undefined, page(9))).toEqual({ reason: 'no-environment' })
    expect(await route.call(workContexts.list, undefined, page(3))).toEqual({ reason: 'unavailable' })
    const blank = { operationId: crypto.randomUUID(), title: ' ', entries: [] }
    expect(await route.call(workContexts.create, blank, page(1))).toEqual({ reason: 'invalid' })
  })
})
