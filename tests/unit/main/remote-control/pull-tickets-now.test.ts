/** Tickets und Fortschritt eines Pull Requests kommen vom Rechner, auch neben älteren Angaben der Plattform (530, 531). */
import { expect, it } from 'vitest'
import type { PrView } from '@src/shared/pull-request-view'
import { computer, glance, view } from './pulls-harness'

it('nennt immer die Tickets von jetzt, auch neben gemerkten Prüfungen und ohne die Plattform zu fragen', async () => {
  const { pulls, read, content, clock } = computer()
  const id = (await pulls.list()).rows[0]!.id
  const checks: PrView['checks'] = [{ name: 'Lint', state: 'passed' }]
  const old = { ...view, head: 'a', checks, descriptionCut: true as const }
  read.mockResolvedValue({ value: { glance: glance('x', { progress: { built: 0, total: 1 } }), view: old } })
  const now = (state: string, built: number, recorded = true) =>
    content.mockResolvedValue({
      value: {
        glance: glance('x', { progress: { built, total: 1 } }),
        view: { ...fromFiles, description: 'Neu', tickets: { items: [{ name: 'a/01', state }], total: 1 } },
        recorded
      }
    })
  const { comments: _comments, ...fromFiles } = view
  now('Bauen', 0)
  // Auch der volle Stand trägt, was seit seinem Beginn auf dem Rechner geschah.
  expect(await pulls.read(id)).toMatchObject({ view: { checks, description: 'Neu', tickets: { total: 1 } } })
  clock.advance(4_000)
  now('Prüfen', 1)
  for (const shown of [await pulls.readAtOnce(id), await pulls.read(id)]) {
    expect(shown).toMatchObject({
      row: { progress: { built: 1, total: 1 } },
      view: { checks, description: 'Neu', tickets: { items: [{ state: 'Prüfen' }] } }
    })
    expect(shown).not.toHaveProperty('view.descriptionCut')
  }
  // Ohne eigene Akte ist der Text der Liste gekürzt: Dann gilt der aus den Einzelheiten.
  clock.advance(4_000)
  now('Prüfen', 1, false)
  expect(await pulls.readAtOnce(id)).toMatchObject({
    view: { description: 'Export', tickets: { items: [{ state: 'Prüfen' }] } }
  })
  expect(read).toHaveBeenCalledOnce()
  clock.advance(4_000)
  content.mockResolvedValue({ reason: 'missing' })
  expect(await pulls.readAtOnce(id)).toBeUndefined()
})

it('nennt nach dem Verknüpfen sofort die neuen Tickets, in der Liste und einzeln, ohne die Plattform', async () => {
  const { pulls, list, read, content } = computer()
  const id = (await pulls.list()).rows[0]!.id
  read.mockResolvedValue({
    value: { glance: glance('x'), view: { ...view, checks: [{ name: 'Lint', state: 'passed' }] } }
  })
  await pulls.read(id)
  const progress = { built: 0, total: 1 }
  const tickets = { items: [{ name: 'a/01', state: 'Offen' }], total: 1 }
  const { comments: _comments, ...own } = view
  content.mockResolvedValue({ value: { glance: glance('x', { progress }), view: { ...own, tickets }, recorded: true } })
  list.mockResolvedValue({
    value: { project: 'shop', items: [glance('github-org-shop', { progress })], syncedAt: 400_000 }
  })
  expect(await pulls.readAtOnce(id)).toMatchObject({ view: { tickets: { total: 0 } } })
  pulls.renew()
  expect(await pulls.readAtOnce(id)).toMatchObject({ row: { progress }, view: { tickets } })
  expect((await pulls.list()).rows[0]).toMatchObject({ progress })
  expect(read).toHaveBeenCalledOnce()
})
