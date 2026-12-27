/** Speichern überschreibt nie etwas, das der Nutzer nicht gesehen hat, und der eigene Entwurf bleibt (REL-154). */
import { flushPromises, type VueWrapper } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import PullRequestsPage from '@src/renderer/src/components/pull-requests/PullRequestsPage.vue'
import { useEnvironmentStore } from '@src/renderer/src/stores/environment'
import { usePrEditsStore } from '@src/renderer/src/stores/pr-edits'
import { usePullRequestsStore } from '@src/renderer/src/stores/pull-requests'
import { pullRequests } from '@src/shared/contract/pull-requests'
import type { Language } from '@src/shared/i18n'
import { pullRequestMessages } from '@src/shared/i18n/pull-requests'
import { workContextConflicts as conflictsDe } from '@src/shared/i18n/de/work-context-conflicts'
import { workContextConflicts as conflictsEn } from '@src/shared/i18n/en/work-context-conflicts'
import type { PrAction, PrInspection, PrSnapshot, PullRequest } from '@src/shared/pull-requests'
import { deferred } from '@tests/support/deferred'
import { withTickets } from '@src/shared/record-tickets'
import { createFakeApi } from '@tests/unit/fake-api'
import { mountWithApp } from '@tests/unit/mount'

const pr: PullRequest = {
  ...{ id: 'pr-csv', title: 'CSV', description: 'Export als CSV', stage: 'design', branch: 'csv', base: 'main' },
  ...{ assignees: [], worktree: null, contextId: null, platform: null, merged: false, closed: false },
  ...{ blockers: ['#1'], tickets: [], notes: [], favorite: false, approval: null, local: true }
}
const inspection: PrInspection = {
  ...{ head: 'abc', base: 'def', diff: '', dirty: false, checks: [], commits: [], comments: [] },
  ...{ checksPassed: true, login: 'Ada', repository: 'org/demo', workflows: [] }
}

/** Die Seite mit einer Akte im Speicher; `outside` ändert sie an Minimap vorbei, `change` prüft wie der Kern die Fassung. */
async function page(language: Language = 'de', wait?: Promise<void>) {
  const words = pullRequestMessages[language]
  const disk = { revision: 1, items: [pr] }
  const list = (): PrSnapshot => ({ ...disk, items: [...disk.items], syncedAt: null, invalid: 0, login: 'Ada' })
  const outside = (fields: Partial<PullRequest>) => {
    disk.items = disk.items.map((item) => ({ ...item, ...fields }))
    disk.revision++
  }
  const sent: PrAction[] = []
  const api = createFakeApi()
  api.answer(pullRequests.list, () => ({ value: list() }))
  api.answer(pullRequests.inspect, () => ({ value: inspection }))
  api.answer(pullRequests.cancel, () => undefined)
  api.answer(pullRequests.change, async ({ revision, action }) => {
    if (wait) await wait
    if (revision !== disk.revision) return { reason: 'stale' }
    sent.push(action)
    if (action.kind === 'edit') {
      const { title, tickets } = action
      outside({ title, description: withTickets(action), tickets })
    } else if (action.kind === 'dependencies')
      outside(action.request.op === 'blockers' ? { blockers: [...action.request.refs] } : { base: action.request.base })
    return { value: list() }
  })
  const { wrapper } = mountWithApp(PullRequestsPage, { api, language, attach: true })
  await flushPromises()
  const store = usePullRequestsStore()
  store.open(pr.id)
  await flushPromises()
  const press = async (label: string, within: Pick<VueWrapper, 'findAll'> = wrapper) => {
    const element = within.findAll('button').find((one) => one.text() === label)!.element as HTMLButtonElement
    element.focus()
    if (element.form && element.type === 'submit') element.form.requestSubmit(element)
    else element.click()
    await flushPromises()
  }
  const { change, save, refresh, cancel } = words.pullRequests
  return {
    ...{ wrapper, store, disk, outside, sent, words, press },
    edit: () => press(change),
    save: () => press(save),
    /** „Neu laden“ im Kopf der Seite. */
    reload: () => press(refresh),
    cancel: () => press(cancel),
    /** Das neue Lesen ohne Zutun des Nutzers. */
    reread: async () => {
      await store.load()
      await flushPromises()
    },
    title: () => wrapper.get<HTMLInputElement>('form input[maxlength="512"]'),
    text: () => wrapper.get<HTMLTextAreaElement>('form textarea[rows="8"]'),
    tickets: () => wrapper.get<HTMLTextAreaElement>('form textarea[rows="3"]'),
    cards: () => wrapper.findAll('.pr-edit-conflict')
  }
}

describe('Beschreibung eines Pull Requests, die sich außen geändert hat', () => {
  afterEach(() => vi.restoreAllMocks())

  it('holt die Frage nach „Neu laden“ in den Blick, aber nicht, während jemand tippt', async () => {
    const view = await page()
    const scrolled = vi.spyOn(Element.prototype, 'scrollIntoView')
    await view.edit()
    await view.text().setValue('Mein Text')
    view.text().element.focus()
    view.outside({ description: 'Fremder Text' })
    await view.reread()
    expect(view.cards()).toHaveLength(1)
    expect(scrolled).not.toHaveBeenCalled()
    view.outside({ description: 'Export als CSV' })
    await view.reread()
    expect(view.cards()).toHaveLength(0)
    view.outside({ description: 'Fremder Text' })
    await view.reload()
    expect(scrolled.mock.contexts).toEqual([view.cards()[0]!.element])
  })

  it.each([
    ['de', conflictsDe],
    ['en', conflictsEn]
  ] as const)(
    'abgelehnt, neu geladen, noch einmal gespeichert: fragt, statt den fremden Text zu überschreiben (%s)',
    async (language, conflicts) => {
      const view = await page(language)
      await view.edit()
      await view.text().setValue('Mein Text')
      view.outside({ description: 'Fremder Text' })
      await view.save()
      expect(view.wrapper.text()).toContain(view.words.pullRequests.errors.stale)
      await view.reload()
      await view.save()

      expect(view.sent).toEqual([])
      expect(view.disk.items[0]!.description).toBe('Fremder Text')
      expect(view.text().element.value).toBe('Mein Text')
      const card = view.cards()[0]!
      for (const text of ['Export als CSV', 'Mein Text', 'Fremder Text', conflicts.own, conflicts.other])
        expect(card.text()).toContain(text)
      expect(view.wrapper.findAll('[role=alert]').map((one) => one.text())).toEqual([view.words.prEdits.changed])
      expect(document.activeElement).toBe(card.element)

      await view.press(conflicts.keep, card)
      expect(view.cards()).toHaveLength(0)
      expect((document.activeElement as HTMLElement).textContent).toBe(view.words.pullRequests.save)
      await view.save()
      expect(view.disk.items[0]!.description).toBe('Mein Text')
      expect(view.wrapper.get('p.description').text()).toBe('Mein Text')
    }
  )

  it('ohne Zutun neu gelesen, vor dem ersten Speichern: fragt ebenso', async () => {
    const view = await page()
    await view.edit()
    await view.text().setValue('Mein Text')
    view.outside({ description: 'Fremder Text' })
    await view.reread()
    await view.save()
    expect(view.sent).toEqual([])
    expect(view.disk.items[0]!.description).toBe('Fremder Text')

    await view.press(conflictsDe.take, view.cards()[0]!)
    expect(view.text().element.value).toBe('Fremder Text')
    await view.save()
    expect(view.disk.items[0]!.description).toBe('Fremder Text')
  })

  it('fragt auch zu Feldern ohne eigene Änderung und speichert danach die gewählte Fassung', async () => {
    const view = await page()
    await view.edit()
    await view.title().setValue('CSV und PDF')
    view.outside({ description: 'Fremder Text', tickets: ['a.md', 'b.md'] })
    await view.reread()
    await view.save()
    expect(view.sent).toEqual([])
    expect(view.text().element.value).toBe('Export als CSV')
    for (const card of view.cards()) await view.press(conflictsDe.take, card)
    expect(view.text().element.value).toBe('Fremder Text')
    expect(view.tickets().element.value).toBe('a.md\nb.md')
    await view.save()
    expect(view.sent).toEqual([
      { kind: 'edit', id: pr.id, title: 'CSV und PDF', description: 'Fremder Text', tickets: ['a.md', 'b.md'] }
    ])
  })

  it('fragt je Feld und führt zum nächsten; eine zweite Änderung außen sperrt die Wahl bis zum neuen Vergleich', async () => {
    const view = await page()
    await view.edit()
    await view.title().setValue('Mein Titel')
    await view.tickets().setValue('a.md\nmein.md')
    view.outside({ title: 'Fremder Titel', tickets: ['fremd.md'] })
    await view.reread()
    const [first, second] = view.cards()
    const choice = first!.get<HTMLButtonElement>('.choice')
    choice.element.focus()
    view.outside({ title: 'Noch fremder' })
    await view.reread()
    expect(choice.element.disabled).toBe(true)
    expect(document.activeElement).toBe(first!.get('.recompare').element)
    await view.press(conflictsDe.recompare, first!)
    expect(first!.text()).toContain('Noch fremder')
    await view.press(conflictsDe.keep, first!)
    expect(document.activeElement).toBe(second!.element)
    await view.press(conflictsDe.take, second!)
    await view.save()
    expect(view.disk.items[0]).toMatchObject({ title: 'Mein Titel', tickets: ['fremd.md'] })
  })

  it.each([
    ['verschwindet', []],
    ['nicht mehr zu lesen ist', [{ ...pr, damage: { kind: 'no-head', file: 'pr-csv.md', unread: true } } as const]]
  ])('behält den Entwurf sichtbar, wenn die Akte %s, und danach im Formular', async (_state, items) => {
    const view = await page()
    await view.edit()
    await view.text().setValue('Mein Text')
    const before = view.disk.items
    view.disk.items = [...items]
    view.disk.revision++
    await view.reload()
    const kept = view.wrapper.get(`section[aria-label="${view.words.prEdits.kept}"]`)
    expect(kept.get('textarea').element.value).toBe('Mein Text')
    view.disk.items = before
    view.disk.revision++
    await view.reload()
    expect(view.text().element.value).toBe('Mein Text')
  })

  it('behält den Entwurf bei einer beschädigten Akte und über einen anderen Reiter; Abbrechen verwirft ihn', async () => {
    const view = await page()
    await view.edit()
    await view.text().setValue('Mein Text')
    view.outside({ damage: { kind: 'syntax', file: 'pr-csv.md' } })
    await view.reload()
    expect(view.text().element.value).toBe('Mein Text')
    await view.press(view.words.pullRequests.tabs.review)
    await view.press(view.words.pullRequests.tabs.overview)
    expect(view.text().element.value).toBe('Mein Text')
    await view.cancel()
    await view.edit()
    expect(view.text().element.value).toBe('Export als CSV')
  })

  it('verliert nicht, was während des Speicherns getippt wird', async () => {
    const view = await page()
    await view.edit()
    await view.text().setValue('Mein Text')
    const saving = view.save()
    await view.text().setValue('Mein Text, länger')
    await saving
    expect(view.disk.items[0]!.description).toBe('Mein Text')
    expect(view.text().element.value).toBe('Mein Text, länger')
    await view.save()
    expect(view.disk.items[0]!.description).toBe('Mein Text, länger')
  })
})

describe('Abhängigkeiten, die sich außen geändert haben', () => {
  const links = pullRequestMessages.de.prDependencies

  it('Blocker: fragt, statt einen fremden Blocker zu überschreiben, und folgt ohne eigene Änderung der Akte', async () => {
    const view = await page()
    const form = view.wrapper.findAll('details form').at(-1)!
    const field = form.get<HTMLTextAreaElement>('textarea')
    view.outside({ blockers: ['#1', '#2'] })
    await view.reread()
    expect(field.element.value).toBe('#1\n#2')
    await field.setValue('#1\n#2\n#3')
    view.outside({ blockers: ['#1', '#2', '#9'] })
    await view.reread()
    await view.press(links.apply, form)
    expect(view.sent).toEqual([])
    expect(form.get('.pr-edit-conflict').text()).toContain('#9')
    await view.press(conflictsDe.take, form)
    expect(field.element.value).toBe('#1\n#2\n#9')
    // „Blocker speichern“ ist gesperrt: Es gibt nichts zu speichern.
    expect(document.activeElement).toBe(field.element)
  })

  it('Ziel-Branch: fragt, statt einen fremden zu überschreiben', async () => {
    const view = await page()
    const form = view.wrapper.get('details form')
    await form.get('input').setValue('develop')
    view.outside({ base: 'release' })
    await view.reread()
    await view.press(links.change, form)
    expect(view.sent).toEqual([])
    await view.press(conflictsDe.keep, form)
    await view.press(links.change, form)
    expect(view.disk.items[0]!.base).toBe('develop')
  })
})

describe('Späte Antwort auf Speichern', () => {
  it('gehört nicht zum neu geöffneten Formular derselben Akte', async () => {
    const ready = deferred<void>()
    const view = await page('de', ready.promise)
    await view.edit()
    await view.text().setValue('Unterwegs')
    const saving = view.save()
    await view.cancel()
    await view.edit()
    await view.text().setValue('Neuer Entwurf')
    ready.resolve()
    await saving
    await flushPromises()
    expect(view.store.saving).toBe(false)
    expect(view.text().element.value).toBe('Neuer Entwurf')
    expect(view.cards()).toHaveLength(1)
    const card = view.cards()[0]!
    expect(card.findAll('.copy').map((copy) => copy.element.textContent)).toEqual([
      pr.description,
      'Neuer Entwurf',
      'Unterwegs'
    ])
    await view.save()
    expect(view.disk.items[0]!.description).toBe('Unterwegs')
  })

  it('lässt die Akte derselben Kennung im anderen Ordner unberührt', async () => {
    const ready = deferred<void>()
    const view = await page('de', ready.promise)
    const folders = useEnvironmentStore()
    const drafts = usePrEditsStore()
    folders.environment = { name: 'A', path: '/a' }
    await view.edit()
    await view.text().setValue('Aus A')
    const saving = view.save()
    await view.text().setValue('Weiter in A')
    folders.environment = { name: 'B', path: '/b' }
    drafts.open({ ...pr, description: 'Aus B' }, ['title', 'description', 'tickets'])
    const other = drafts.editsOf(pr.id)
    ready.resolve()
    await saving
    await flushPromises()
    expect(view.store.saving).toBe(false)
    expect(drafts.editsOf(pr.id)).toBe(other)
    folders.environment = { name: 'A', path: '/a' }
    expect(drafts.editsOf(pr.id).description).toMatchObject({ from: 'Aus A', to: 'Weiter in A' })
  })
})
