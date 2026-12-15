import { flushPromises } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import WorktreeTop from '@src/renderer/src/components/sessions/WorktreeTop.vue'
import type { WorktreeView } from '@src/shared/git/worktrees'
import { useWorkflowStateStore } from '@src/renderer/src/stores/workflow-state'
import { useWorktreesStore } from '@src/renderer/src/stores/worktrees'
import { useWorktreePreparationStore } from '@src/renderer/src/stores/worktree-preparation'
import { useShellsStore } from '@src/renderer/src/stores/shells'
import { defaultConfig } from '@src/shared/workflow/config'
import type { Ticket } from '@src/shared/workflow/model'
import { snapshot, ticket } from '@tests/unit/builders'
import { mountWithApp } from '@tests/unit/mount'
import { fakeApi } from '@tests/unit/api-module'

// Kopf der Worktree-Ansicht: Zustand in Faktenwörtern und der eine Schritt (worktree-management/24, 28).

let mounted: { unmount(): void } | undefined
afterEach(() => {
  mounted?.unmount()
  mounted = undefined
})

const PATH = '/repo.worktrees/board-04'

const worktree = (fields: Partial<WorktreeView> = {}): WorktreeView => ({
  path: PATH,
  branch: 'minimap/board/04-karte',
  base: 'main',
  owner: { kind: 'ticket', feature: 'board', number: '04' },
  state: { kind: 'ahead', commits: 3 },
  since: 1,
  ...fields
})

const columns = {
  inbox: 'Eingang',
  clarify: 'Klären',
  ready: 'Bereit',
  build: 'Bauen',
  verify: 'Nachprüfen',
  closed: 'Geschlossen'
}

async function top(view: WorktreeView | undefined, fields: Partial<Ticket> = {}, path: string | null = PATH) {
  const { wrapper, api } = mountWithApp(WorktreeTop, {
    props: {
      path,
      environmentPath: '/repo',
      counts: [{ status: 'running', count: 1 }],
      showCounts: true,
      statusFilter: []
    },
    api: { host: { id: 'win32' } }
  })
  mounted = wrapper
  useWorktreesStore().worktrees = view ? [view] : []
  useWorkflowStateStore().config = defaultConfig(columns, 'P', 'F', 'B')
  useWorkflowStateStore().snapshot = snapshot({
    tickets: [ticket({ feature: 'board', number: '04', ...fields, path: '.scratch/board/issues/04-karte.md' })]
  })
  await flushPromises()
  return { wrapper, api }
}

type Wrapper = Awaited<ReturnType<typeof top>>['wrapper']
const facts = (wrapper: Wrapper) => wrapper.findAll('.meta .state').map((fact) => fact.text())
const step = (wrapper: Wrapper) => wrapper.findAll('.button.primary').map((button) => button.text())
const tools = (wrapper: Wrapper) => wrapper.findAll('.tools button').map((button) => button.text())

describe('WorktreeTop: Zustand und Schritt (worktree-management/24, 28)', () => {
  it('Ticket erledigt: Faktenwörter in fester Reihenfolge, „Zusammenführen …“ ist der eine Primärknopf', async () => {
    const { wrapper } = await top(worktree({ behind: 2 }), { status: 'resolved' })
    expect(facts(wrapper)).toEqual(['3 Commits voraus', 'Ticket erledigt', '2 Commits zurück'])
    expect(wrapper.get('.meta').text()).toMatch(/board\s*#04/)
    expect(wrapper.get('.meta .branch').text()).toBe('minimap/board/04-karte')
    expect(wrapper.get('.meta .base').text()).toBe('main')
    expect(step(wrapper)).toEqual(['Zusammenführen …'])
    expect(tools(wrapper)).not.toContain('Zusammenführen …')
    await wrapper.get('.button.primary').trigger('click')
    expect(useWorktreesStore().merging).toBe(PATH)
  })

  it('Ticket in der Prüfspalte: „Ticket in Prüfung“ mit „Zusammenführen …“ (Q46)', async () => {
    const { wrapper } = await top(worktree(), { status: 'claimed', stage: 'verify' })
    expect(facts(wrapper)).toEqual(['3 Commits voraus', 'Ticket in Prüfung'])
    expect(step(wrapper)).toEqual(['Zusammenführen …'])
  })

  it('Ticket offen: nichts hervorgehoben, „Zusammenführen …“ steht leise bei den Werkzeugen (Q45)', async () => {
    const { wrapper } = await top(worktree())
    expect(facts(wrapper)).toEqual(['3 Commits voraus', 'Ticket offen'])
    expect(step(wrapper)).toEqual([])
    expect(tools(wrapper)).toEqual([
      'Im Explorer öffnen',
      'Im Terminal öffnen',
      'Pfad kopieren',
      'Zusammenführen …',
      'Worktree entfernen …'
    ])
    expect(wrapper.findAll('.tools button').every((button) => button.classes('quiet'))).toBe(true)
  })

  it('offene Änderungen verdecken die Commits voraus nicht', async () => {
    const { wrapper } = await top(worktree({ state: { kind: 'dirty', commits: 5 } }), { status: 'resolved' })
    expect(facts(wrapper)).toEqual(['5 Commits voraus', 'offene Änderungen', 'Ticket erledigt'])
    expect(step(wrapper)).toEqual([])
  })

  it('vor dem ersten Lesen und ohne lesbaren Zustand: „Zustand unbekannt“ statt eines Schritts', async () => {
    const { wrapper } = await top(undefined)
    expect(wrapper.get('.meta').text()).toBe('Zustand unbekannt')
    expect(step(wrapper)).toEqual([])
    expect(tools(wrapper)).toContain('Pfad kopieren')
    useWorktreesStore().worktrees = [worktree({ state: null })]
    await flushPromises()
    expect(facts(wrapper)).toEqual(['Zustand unbekannt'])
    expect(step(wrapper)).toEqual([])
  })

  it('„Pfad kopieren“ unter den Werkzeugen; keine Faktenzeile und keine Statuszähler mehr (Q52)', async () => {
    const { wrapper, api } = await top(worktree())
    const copy = wrapper.findAll('.tools button').find((button) => button.text() === 'Pfad kopieren')
    await copy!.trigger('click')
    expect(api.clipboard.writeText).toHaveBeenCalledWith(PATH)
    expect(wrapper.find('.worktree-facts').exists()).toBe(false)
    expect(wrapper.find('.counts').exists()).toBe(false)
  })

  it('fehlt: „Eintrag entfernen …“ öffnet die Rückfrage', async () => {
    const { wrapper } = await top(worktree({ state: { kind: 'missing' } }))
    expect(facts(wrapper)).toEqual(['fehlt'])
    expect(wrapper.get('.meta .state').classes()).toContain('missing')
    expect(step(wrapper)).toEqual(['Eintrag entfernen …'])
    expect(tools(wrapper)).toEqual(['Pfad kopieren'])
    await wrapper.get('.button.primary').trigger('click')
    expect(useWorktreesStore().removingEntries).toBe(true)
  })

  it('fehlt mit fremder Sperre: „fremd gesperrt“, keine Aktion zum Entfernen', async () => {
    const { wrapper } = await top(worktree({ state: { kind: 'missing' }, lockedByOther: true }))
    expect(facts(wrapper)).toEqual(['fehlt', 'fremd gesperrt'])
    expect(step(wrapper)).toEqual([])
    expect(tools(wrapper)).toEqual(['Pfad kopieren'])
  })

  it('zusammengeführt: „Aufräumen“ und bei „neben der Basis“ „Worktree entfernen …“ öffnen ihre Rückfragen', async () => {
    const { wrapper } = await top(worktree({ state: { kind: 'merged' } }))
    expect(step(wrapper)).toEqual(['Aufräumen'])
    await wrapper.get('.button.primary').trigger('click')
    expect(useWorktreesStore().cleaning).toBe(PATH)
    useWorktreesStore().worktrees = [worktree({ state: { kind: 'merged' }, offBase: { mainBranch: 'x' } })]
    await flushPromises()
    expect(step(wrapper)).toEqual(['Worktree entfernen …'])
    await wrapper.get('.button.primary').trigger('click')
    expect(useWorktreesStore().removingWorktree).toBe(PATH)
  })

  it('gesperrt: sichtbar, fokussierbar, mit dem Grund im Namen; ein Klick tut nichts', async () => {
    const { wrapper } = await top(worktree({ state: { kind: 'merged' } }))
    useShellsStore().shells = [{ id: 'sh1', state: 'open', worktree: PATH } as never]
    await flushPromises()
    expect(step(wrapper)).toEqual(['Aufräumen · 1 Terminal offen'])
    const button = wrapper.get('.button.primary')
    expect(button.attributes('aria-disabled')).toBe('true')
    expect(button.attributes('disabled')).toBeUndefined()
    await button.trigger('click')
    expect(useWorktreesStore().cleaning).toBeUndefined()
  })
})

describe('WorktreeTop: „nicht vorbereitet“ und „Vorbereiten“ (worktree-management/20)', () => {
  it('nennt den Zustand und bietet „Vorbereiten“; der Klick öffnet den Dialog', async () => {
    const { wrapper } = await top(worktree({ state: { kind: 'clean' }, unprepared: true }))
    expect(facts(wrapper)).toEqual(['sauber', 'Ticket offen', 'nicht vorbereitet'])
    expect(step(wrapper)).toEqual(['Vorbereiten'])
    fakeApi().git.prepareWorktree.mockReturnValue(new Promise(() => {}))
    await wrapper.get('.button.primary').trigger('click')
    expect(useWorktreePreparationStore().preparing?.path).toBe(PATH)
  })

  it('ein offenes Terminal darin sperrt es, mit dem Wort, warum', async () => {
    const { wrapper } = await top(worktree({ state: { kind: 'clean' }, unprepared: true }))
    useShellsStore().shells = [{ id: 'sh1', state: 'open', worktree: PATH } as never]
    await flushPromises()
    expect(step(wrapper)).toEqual(['Vorbereiten · 1 Terminal offen'])
    expect(wrapper.get('.button.primary').attributes('aria-disabled')).toBe('true')
  })

  it('vorbereitet: kein „Vorbereiten“', async () => {
    const { wrapper } = await top(worktree({ state: { kind: 'clean' } }))
    expect([...step(wrapper), ...tools(wrapper)]).not.toContain('Vorbereiten')
  })
})

describe('WorktreeTop: der Hauptordner (Q29)', () => {
  it('kein Zustand und kein Schritt; Ordner, Öffnen und Zähler wie bisher', async () => {
    const { wrapper, api } = await top(undefined, {}, null)
    expect(wrapper.get('h1').text()).toBe('Hauptordner')
    expect(facts(wrapper)).toEqual([])
    expect(step(wrapper)).toEqual([])
    expect(wrapper.find('.tools').exists()).toBe(false)
    expect(wrapper.findAll('.list-buttons button').map((button) => button.text())).toEqual([
      'Im Explorer öffnen',
      'Im Terminal öffnen'
    ])
    expect(wrapper.get('.worktree-facts .folder').text()).toBe('/repo')
    expect(wrapper.find('.counts').exists()).toBe(true)
    api.git.openFolder.mockResolvedValue({ ok: true })
    await wrapper.get('.open-folder').trigger('click')
    expect(api.git.openFolder).toHaveBeenCalledWith({ path: '/repo' })
  })
})
