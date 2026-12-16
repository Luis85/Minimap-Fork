import { describe, expect, it, vi } from 'vitest'
import { ref } from 'vue'
import { useBacklogSearch } from '@src/renderer/src/composables/use-backlog-search'
import { epicCardOf, type BacklogInput } from '@src/shared/workflow/backlog'
import { feature } from '../../../builders'

const features = [
  feature({ id: 'login', title: 'Login', epic: 'konto' }),
  feature({ id: 'logout', title: 'Logout', epic: 'konto' }),
  feature({ id: 'board', title: 'Board' })
]
const input: BacklogInput = {
  features,
  epics: [{ id: 'konto', title: 'Konto', description: '' }],
  showSunset: false,
  figuresOf: () => undefined,
  attentionOf: () => ({ needsYou: 0, running: 0 })
}

function setup(options: { epicMode?: boolean; open?: boolean } = {}) {
  const query = ref('')
  const showEpic = vi.fn()
  const showBoard = vi.fn()
  const search = useBacklogSearch({
    query: () => query.value,
    input: () => input,
    openCard: () => (options.open ? epicCardOf(input, 'konto') : undefined),
    epicMode: () => options.epicMode ?? false,
    visible: () => features,
    attentionOf: input.attentionOf,
    showEpic,
    showBoard
  })
  return { search, query, showEpic, showBoard }
}

describe('useBacklogSearch: Suche im Feature Backlog (technik/249)', () => {
  it('ohne Epics: flache Treffer, Überschrift mit Zahl, Enter öffnet das erste Feature', () => {
    const { search, query, showBoard } = setup()
    expect(search.searching.value).toBe(false)
    expect(search.listHeading.value).toBe('3 Features')
    expect(search.searchLabel.value).toBeUndefined()
    query.value = 'board '
    expect(search.searching.value).toBe(true)
    expect(search.listHeading.value).toBe('1 von 3 Features')
    search.openFirst()
    expect(showBoard).toHaveBeenCalledWith('board')
  })

  it('mit Epics: Enter öffnet zuerst ein passendes Epic, sonst das erste Feature', () => {
    const { search, query, showEpic, showBoard } = setup({ epicMode: true })
    expect(search.searchLabel.value).toBe('Features und Epics suchen')
    query.value = 'konto'
    search.openFirst()
    expect(showEpic).toHaveBeenCalledWith('konto')
    query.value = 'logout'
    expect(search.listHeading.value).toMatch(/^1 Treffer: 0 Epics, 1 Feature/)
    search.openFirst()
    expect(showBoard).toHaveBeenCalledWith('logout')
  })

  it('auf der Seite eines Epics nur seine Features', () => {
    const { search, query, showBoard } = setup({ epicMode: true, open: true })
    expect(search.listHeading.value).toBe('2 Features')
    expect(search.searchLabel.value).toBe('Features in diesem Epic suchen')
    query.value = 'board'
    expect(search.inEpic.value).toEqual([])
    expect(search.listHeading.value).toBe('0 Treffer in diesem Epic')
    search.openFirst()
    expect(showBoard).not.toHaveBeenCalled()
  })
})
