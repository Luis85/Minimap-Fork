/** Nach welcher Zeile die Karten der Berichte stehen (remote-control/143). */
import { expect, it } from 'vitest'
import { pagesIn } from '@src/renderer/src/phone/chat/chat-pages'

const page = (id: string) => ({ id, title: id, purpose: 'report' as const, project: 'minimap', changedMs: 0 })

it('stellt eine Karte hinter die Zeile, in der ihre Stelle liegt, mehrere in ihrer Folge', () => {
  const cards = pagesIn(
    [0, 1, 4],
    [
      { at: 1, page: page('a') },
      { at: 3, page: page('b') },
      { at: 4, page: page('c') },
      { at: 6, page: page('d') }
    ]
  )
  expect([...cards].map(([key, pages]) => [key, pages.map(({ id }) => id)])).toEqual([
    [0, ['a']],
    [1, ['b', 'c']],
    [4, ['d']]
  ])
})

it('hält eine Karte, deren Zeile noch nicht geladen ist, bei der ersten, und ohne Zeilen gibt es keine', () => {
  expect([...pagesIn([5], [{ at: 5, page: page('a') }]).keys()]).toEqual([5])
  expect(pagesIn([], [{ at: 1, page: page('a') }]).size).toBe(0)
  expect(pagesIn([0], undefined).size).toBe(0)
})
