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

function harness() {
  const contexts = createWorkContexts(memoryWorkContextStore(), files)
  return routeHarness<Page>((router) =>
    routeWorkContexts(router, contexts, {
      environmentOf: (sender) => {
        const path = windows.get(sender.id)
        return path ? { name: 'x', path } : undefined
      }
    } as Parameters<typeof routeWorkContexts>[2])
  )
}

describe('Route der Arbeitsstände (M15, Ticket 49)', () => {
  it('liest und schreibt nur im Projekt des Fensters', async () => {
    const route = harness()
    const made = await route.call(workContexts.create, { title: 'Stand', content: 'eins' }, page(1))
    if (!('value' in made)) throw new Error('nicht angelegt')
    const { id } = made.value
    expect(await route.call(workContexts.read, { id }, page(1))).toEqual(made)
    expect(await route.call(workContexts.read, { id }, page(2))).toEqual({ reason: 'not-found' })
    expect(await route.call(workContexts.update, { id, base: 1, content: 'fremd' }, page(2))).toEqual({
      reason: 'not-found'
    })
    expect(await route.call(workContexts.update, { id, base: 1, content: 'zwei' }, page(1))).toMatchObject({
      value: { revision: 2, content: 'zwei' }
    })
    expect(await route.call(workContexts.list, undefined, page(1))).toMatchObject({ value: [{ id, revision: 2 }] })
    expect(await route.call(workContexts.list, undefined, page(2))).toEqual({ value: [] })
  })
  it('meldet Fenster ohne Ordner, fehlende Ordner und ungültige Titel mit Grund', async () => {
    const route = harness()
    expect(await route.call(workContexts.list, undefined, page(9))).toEqual({ reason: 'no-environment' })
    expect(await route.call(workContexts.list, undefined, page(3))).toEqual({ reason: 'unavailable' })
    expect(await route.call(workContexts.create, { title: ' ', content: '' }, page(1))).toEqual({ reason: 'invalid' })
  })
})
