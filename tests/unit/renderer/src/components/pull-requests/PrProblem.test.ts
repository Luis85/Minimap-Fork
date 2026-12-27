/** Der Grund einer Ablehnung steht dort, wo der Nutzer gehandelt hat (native-pull-requests/29, REL-147). */
import { flushPromises, type DOMWrapper } from '@vue/test-utils'
import * as fc from 'fast-check'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import PullRequestsPage from '@src/renderer/src/components/pull-requests/PullRequestsPage.vue'
import { usePullRequestsStore } from '@src/renderer/src/stores/pull-requests'
import { useWorkContextsStore } from '@src/renderer/src/stores/work-contexts'
import { pullRequests } from '@src/shared/contract/pull-requests'
import type { Language } from '@src/shared/i18n'
import { pullRequestMessages } from '@src/shared/i18n/pull-requests'
import type { PrInspection, PrReason, PrResult, PrSnapshot, PullRequest } from '@src/shared/pull-requests'
import { createFakeApi } from '@tests/unit/fake-api'
import { mountWithApp } from '@tests/unit/mount'

const words = pullRequestMessages.de.pullRequests
const pr: PullRequest = {
  ...{ id: 'pr-csv', title: 'CSV', description: 'Export als CSV', stage: 'design', branch: 'csv', base: 'main' },
  ...{ assignees: [], worktree: null, contextId: null, platform: null, merged: false, closed: false },
  ...{ blockers: [], tickets: ['a.md'], favorite: false, approval: null, local: true },
  notes: [
    { text: 'Erster Befund', head: 'abc', createdAt: 1, resolved: false },
    { text: 'Zweiter Befund', head: 'abc', createdAt: 2, resolved: false }
  ]
}
const platform: NonNullable<PullRequest['platform']> = {
  ...{
    kind: 'github',
    repository: 'org/demo',
    number: 7,
    url: '',
    head: 'abc',
    labels: [],
    draft: false,
    author: 'Ada'
  }
}
const inspection: PrInspection = {
  ...{ head: 'abc', base: 'def', diff: '', dirty: false, checks: [], commits: [], comments: [] },
  ...{ checksPassed: true, login: 'Ada', repository: 'org/demo', workflows: [] }
}

/** `get` und `findAll` liefern verschiedene Hüllen; gebraucht wird nur das hier. */
type Found = Pick<DOMWrapper<Element>, 'element' | 'trigger' | 'findAll'>
interface Setup {
  fields?: Partial<PullRequest>
  language?: Language
  tab?: ReturnType<typeof usePullRequestsStore>['tab']
}
async function page({ fields = {}, language = 'de', tab = 'overview' }: Setup = {}) {
  const item = { ...pr, ...fields }
  const state: PrSnapshot = {
    items: [item, { ...pr, id: 'pr-pdf', title: 'PDF', branch: 'pdf' }],
    revision: 1,
    syncedAt: null,
    invalid: 0,
    login: 'Ada'
  }
  const answer: { change: () => PrResult<PrSnapshot> | Promise<PrResult<PrSnapshot>> } = {
    change: () => ({ reason: 'damaged' })
  }
  const api = createFakeApi()
  api.answer(pullRequests.list, () => ({ value: state }))
  api.answer(pullRequests.inspect, () => ({ value: inspection }))
  api.answer(pullRequests.cancel, () => undefined)
  api.answer(pullRequests.claim, () => ({ value: null }))
  api.answer(pullRequests.change, async () => {
    await nextTick()
    // Chromium nimmt einem gesperrten Knopf den Fokus.
    if (document.activeElement?.matches(':disabled')) (document.activeElement as HTMLElement).blur()
    return answer.change()
  })
  const { wrapper } = mountWithApp(PullRequestsPage, { api, language, attach: true })
  await flushPromises()
  const store = usePullRequestsStore()
  store.open(item.id)
  await flushPromises()
  store.tab = tab
  await flushPromises()
  const button = (label: string, within: Pick<Found, 'findAll'> = wrapper) =>
    within.findAll('button').find((one) => one.text() === label)!
  /** Wie im Browser: Der Klick setzt den Fokus, ein Knopf im Formular sendet es ab. */
  const press = async (found: Omit<Found, 'findAll'>) => {
    // Einen Knopf in einem zugeklappten Abschnitt erreicht der Nutzer nicht: Er klappt ihn erst auf.
    found.element.closest('details')?.setAttribute('open', '')
    const element = found.element as HTMLButtonElement
    element.focus()
    if (element.form && element.type === 'submit') element.form.dispatchEvent(new Event('submit'))
    else await found.trigger('click')
    await flushPromises()
  }
  return { wrapper, store, answer, state, button, press, api }
}
type Page = Awaited<ReturnType<typeof page>>

/** Genau eine Meldung, in `place`, und der Fokus wieder auf `control`. */
function expectReason({ wrapper }: Page, place: Element, control: Element, text = words.errors.damaged) {
  const alerts = wrapper.findAll('[role=alert]')
  expect(alerts.map((one) => one.text())).toEqual([text])
  expect(place.contains(alerts[0]!.element)).toBe(true)
  expect(document.activeElement).toBe(control)
}

describe('Grund einer Ablehnung in der Einzelansicht', () => {
  afterEach(() => vi.restoreAllMocks())

  it.each([
    ['de', 'damaged'],
    ['en', 'damaged'],
    ['de', 'conflict'],
    ['en', 'stale'],
    ['de', 'invalid']
  ] as const)(
    'Text: steht neben „Speichern“, das Getippte und der Fokus bleiben (%s, %s)',
    async (language, reason) => {
      const own = pullRequestMessages[language].pullRequests
      const view = await page({ language })
      view.answer.change = () => ({ reason })
      await view.press(view.button(own.change))
      const form = view.wrapper.get('form:has(input[maxlength="512"][required])')
      await form.get('textarea').setValue('Neuer Text')
      const save = view.button(own.save, form)
      await view.press(save)
      expectReason(view, form.element, save.element, own.errors[reason])
      expect(form.get('textarea').element.value).toBe('Neuer Text')
    }
  )

  it('Text: nennt einen Abbruch der Verbindung ebenso, und Neuladen räumt nur die Meldung weg', async () => {
    const view = await page()
    view.answer.change = () => {
      throw new Error('weg')
    }
    await view.press(view.button(words.change))
    const form = view.wrapper.get('form:has(input[maxlength="512"][required])')
    await form.get('textarea').setValue('Neuer Text')
    const save = view.button(words.save, form)
    await view.press(save)
    expectReason(view, form.element, save.element, words.errors.unavailable)
    await view.press(view.button(words.refresh))
    expect(view.wrapper.find('[role=alert]').exists()).toBe(false)
    expect(form.get('textarea').element.value).toBe('Neuer Text')
    view.answer.change = () => ({ value: { ...view.state, items: [{ ...pr, description: 'Neuer Text' }] } })
    await view.press(save)
    expect(view.wrapper.find('[role=alert]').exists()).toBe(false)
    expect(view.wrapper.get('p.description').text()).toBe('Neuer Text')
  })

  it('Text: Der Fokus im Titel bleibt, wenn die Eingabetaste gespeichert hat', async () => {
    const view = await page()
    await view.press(view.button(words.change))
    const form = view.wrapper.get('form:has(input[maxlength="512"][required])')
    const title = form.get('input')
    title.element.focus()
    await form.trigger('submit')
    await flushPromises()
    expectReason(view, form.element, title.element)
  })

  it('Stufe: steht im Kopf des Pull Requests', async () => {
    const view = await page()
    const select = view.wrapper.get<HTMLSelectElement>('.meta select')
    select.element.focus()
    await select.setValue('in-review')
    await flushPromises()
    expectReason(view, view.wrapper.get('.pr-content').element, select.element)
    expect(view.wrapper.find('.meta + [role=alert]').exists()).toBe(true)
    expect(select.element.value).toBe('design')
  })

  it('Arbeitsstand: steht neben „Zuordnen“, die Auswahl bleibt', async () => {
    const view = await page()
    useWorkContextsStore().contexts.push({ id: 'ctx', title: 'Exporte' } as never)
    await flushPromises()
    const assign = view.button(words.assign)
    const row = assign.element.closest('.pr-row')!
    const select = row.querySelector('select')!
    select.value = 'ctx'
    select.dispatchEvent(new Event('change'))
    await flushPromises()
    await view.press(assign)
    expectReason(view, row, assign.element)
    expect(select.value).toBe('ctx')
  })

  it('Fastlane: steht neben dem Schalter', async () => {
    const view = await page({ fields: { platform } })
    const toggle = view.wrapper.get('[role=switch]')
    await view.press(toggle)
    expectReason(view, toggle.element.closest('.pr-row')!, toggle.element)
  })

  it('Blocker: steht im selben Formular', async () => {
    const view = await page()
    const form = view.wrapper.findAll('details form').at(-1)!
    await form.get('textarea').setValue('#12')
    const apply = form.get('button')
    await view.press(apply)
    expectReason(view, form.element, apply.element)
    expect(form.get('textarea').element.value).toBe('#12')
  })

  it('Ziel-Branch: steht im selben Formular', async () => {
    const view = await page()
    const form = view.wrapper.get('details form')
    await form.get('input').setValue('develop')
    const change = form.get('button')
    await view.press(change)
    expectReason(view, form.element, change.element)
  })

  it('Veröffentlichen: steht in der Vorschau', async () => {
    const view = await page()
    await view.press(view.button(words.publish))
    const panel = view.wrapper.get('.pr-panel')
    const confirm = panel.get('.primary')
    await view.press(confirm)
    expectReason(view, panel.element, confirm.element)
  })

  it('Extern gemergt: steht beim Knopf', async () => {
    const view = await page()
    const box = view.wrapper.findAll('details').find((one) => one.text().includes(words.externalMerge))!
    await box.get('input').setValue(true)
    await view.press(box.get('button'))
    expectReason(view, box.element, box.get('button').element)
  })

  it('Befund: steht im Formular, der Entwurf bleibt', async () => {
    const view = await page({ tab: 'review' })
    const form = view.wrapper.get('form:has(textarea[required])')
    await form.get('textarea').setValue('Fehlt noch')
    const save = view.button(words.save, form)
    await view.press(save)
    expectReason(view, form.element, save.element)
    expect(form.get('textarea').element.value).toBe('Fehlt noch')
  })

  it('Erledigen: steht nur bei diesem Befund', async () => {
    const view = await page({ tab: 'review' })
    const panel = view.wrapper.findAll('.pr-panel').find((one) => one.text().includes('Zweiter Befund'))!
    const resolve = view.button(words.resolve, panel)
    await view.press(resolve)
    expectReason(view, panel.element, resolve.element)
  })

  it('Antwort: steht im Formular der Antwort', async () => {
    const view = await page({ tab: 'review' })
    const panel = view.wrapper.findAll('.pr-panel').find((one) => one.text().includes('Zweiter Befund'))!
    const form = panel.get('form')
    await form.get('textarea').setValue('Mache ich')
    await view.press(form.get('button'))
    expectReason(view, form.element, form.get('button').element)
    expect(form.get('textarea').element.value).toBe('Mache ich')
  })

  it('Freigeben: steht beim Knopf', async () => {
    const view = await page({ tab: 'review', fields: { notes: [] } })
    const approve = view.button(words.approve)
    await view.press(approve)
    expectReason(view, approve.element.parentElement!, approve.element)
  })

  it('Plattform: steht unter der Vorschau', async () => {
    const view = await page({ tab: 'discussion', fields: { platform } })
    const section = view.wrapper.findAll('section').find((one) => one.text().includes('org/demo #7'))!
    await view.press(view.button(words.remoteActions.unpair))
    const confirm = section.get('.primary')
    await view.press(confirm)
    expectReason(view, section.element, confirm.element)
  })

  it('Einplanen: steht einmal, beim Kästchen', async () => {
    const view = await page({ tab: 'development', fields: { contextId: 'ctx' } })
    const box = view.wrapper.get('.pr-schedule input')
    ;(box.element as HTMLElement).focus()
    await box.trigger('change')
    await flushPromises()
    expectReason(view, view.wrapper.get('.pr-schedule').element, box.element)
  })

  /** Der Grund steht einmal, im Kopf der Seite. */
  const expectInHead = ({ wrapper }: Page, text: string) => {
    expect(wrapper.findAll('[role=alert]').map((one) => one.text())).toEqual([text])
    expect(wrapper.get('header ~ [role=alert]').element.closest('form, .pr-panel')).toBeNull()
    expect(wrapper.find('.meta ~ [role=alert]').exists()).toBe(false)
  }
  /** Hält die nächste Antwort an, bis `answer` sie gibt. */
  const held = (view: Page) => {
    let answer!: (reply: PrResult<PrSnapshot>) => void
    view.answer.change = () => new Promise<PrResult<PrSnapshot>>((resolve) => (answer = resolve))
    return async (reason: PrReason) => {
      answer({ reason })
      await flushPromises()
    }
  }

  it.each([
    ['anderer Reiter', ({ store }: Page): unknown => (store.tab = 'changes')],
    ['zur Übersicht', ({ store }: Page): unknown => store.showList()],
    ['anderer Pull Request', ({ store }: Page): unknown => store.open('pr-pdf')],
    ['neuer Vergleich', ({ store }: Page): unknown => (store.inspection = { ...inspection, head: 'neu' })]
  ] as const)('ist die Stelle vor der Antwort weg (%s), steht der Grund im Kopf der Seite', async (_, leave) => {
    const view = await page()
    const answer = held(view)
    await view.press(view.button(words.publish))
    await view.press(view.wrapper.get('.pr-panel .primary'))
    leave(view)
    await flushPromises()
    await answer('offline')
    expectInHead(view, words.errors.offline)
  })

  it('verdrängt den Fehler eines Abgleichs, der inzwischen im Kopf steht', async () => {
    const view = await page()
    const answer = held(view)
    await view.press(view.button(words.publish))
    await view.press(view.wrapper.get('.pr-panel .primary'))
    view.store.problem = 'timeout'
    view.store.tab = 'changes'
    await flushPromises()
    await answer('maybe-written')
    expectInHead(view, words.errors['maybe-written'])
  })

  it('steht im Kopf, wenn der Abschnitt der Bedienung vor der Antwort zugeklappt ist', async () => {
    const view = await page()
    const answer = held(view)
    const section = view.wrapper.findAll('details').find((one) => one.text().includes(words.externalMerge))!
    await section.get('input').setValue(true)
    await view.press(section.get('button'))
    ;(section.element as HTMLDetailsElement).open = false
    await answer('offline')
    expectInHead(view, words.errors.offline)
  })

  it('der Stern beim Wechsel zu einem anderen Pull Request: Der Grund steht nicht bei dem', async () => {
    const view = await page()
    const answer = held(view)
    await view.press(view.wrapper.get(`[aria-label="${words.favorite}"]`))
    view.store.open('pr-pdf')
    await flushPromises()
    await answer('damaged')
    expectInHead(view, words.errors.damaged)
  })

  it('Text: „Abbrechen“ vor und nach der Antwort verliert den Grund nicht, ein neues Formular zeigt keinen alten', async () => {
    const view = await page()
    const answer = held(view)
    for (const early of [true, false]) {
      await view.press(view.button(words.change))
      const form = view.wrapper.get('form:has(input[maxlength="512"][required])')
      await view.press(view.button(words.save, form))
      if (!early) await answer('damaged')
      await view.press(view.button(words.cancel, form))
      if (early) await answer('damaged')
      expectInHead(view, words.errors.damaged)
      await view.press(view.button(words.change))
      expectInHead(view, words.errors.damaged)
      await view.press(view.button(words.cancel, view.wrapper.get('form:has(input[maxlength="512"][required])')))
    }
  })

  it('ein gelesener Grund geht beim Wechsel zu einem anderen Pull Request nicht mit', async () => {
    const view = await page()
    await view.press(view.wrapper.get(`[aria-label="${words.favorite}"]`))
    view.store.open('pr-pdf')
    await flushPromises()
    expect(view.wrapper.find('[role=alert]').exists()).toBe(false)
  })

  it('rückt den Grund ins Bild, außer der Nutzer tippt schon woanders', async () => {
    const view = await page()
    const shown: Element[] = []
    vi.spyOn(Element.prototype, 'scrollIntoView').mockImplementation(function (this: Element) {
      shown.push(this)
    })
    const publish = async (elsewhere: boolean) => {
      const answer = held(view)
      await view.press(view.wrapper.get('.pr-panel .primary'))
      const field = view.wrapper.get<HTMLInputElement>('details form input')
      if (elsewhere) field.element.focus()
      await answer('offline')
      if (elsewhere) expect(document.activeElement).toBe(field.element)
    }
    await view.press(view.button(words.publish))
    await publish(false)
    expect(shown).toEqual([view.wrapper.get('.pr-panel [role=alert]').element])
    await publish(true)
    expect(shown).toHaveLength(1)
    expect(view.wrapper.get('.pr-panel [role=alert]').text()).toBe(words.errors.offline)
  })

  it('Zufall: Nach jeder Folge von Ablehnungen steht nur der letzte Grund', async () => {
    const view = await page()
    const reasons: PrReason[] = ['damaged', 'conflict', 'stale', 'busy', 'missing', 'copies']
    const steps = fc.tuple(fc.constantFrom(...reasons), fc.boolean())
    await view.press(view.button(words.change))
    const form = view.wrapper.get('form:has(input[maxlength="512"][required])')
    const save = view.button(words.save, form)
    const star = view.wrapper.get(`[aria-label="${words.favorite}"]`)
    const check = fc.asyncProperty(steps, async ([reason, inForm]) => {
      view.answer.change = () => ({ reason })
      const [place, control] = inForm ? [form.element, save] : [star.element.parentElement!.parentElement!, star]
      await view.press(control)
      expectReason(view, place, control.element, words.errors[reason])
    })
    await fc.assert(check, { numRuns: 40, seed: 147 })
  })
})

describe('Datei und Feld bei einer abgelehnten Veröffentlichung', () => {
  const file = '.minimap/pull-requests/pr-csv.md'
  const failure = { reason: 'damaged', damage: { kind: 'not-kept', file, field: '1.10' } } as const
  const publish = async (view: Page) => {
    await view.press(view.button(words.publish))
    await view.press(view.wrapper.get('.pr-panel .primary'))
  }

  const delayedPublish = async () => {
    const view = await page()
    const pending = Promise.withResolvers<PrResult<PrSnapshot>>()
    view.answer.change = () => pending.promise
    await publish(view)
    return { view, pending }
  }

  it('zeigt die validierte Ablehnung am ausgelösten Vorgang und räumt sie beim Wechsel ab', async () => {
    const view = await page()
    view.answer.change = () => failure
    await publish(view)
    const alerts = view.wrapper.findAll('[role=alert]')
    expect(alerts).toHaveLength(1)
    expect(alerts[0]!.element.closest('.pr-panel')).not.toBeNull()
    expect(alerts[0]!.text()).toContain(`(1.10): ${file}`)
    view.store.open('pr-pdf')
    await flushPromises()
    expect(view.wrapper.text()).not.toContain(file)
  })

  it.each([
    ['load', 1],
    ['load', 2],
    ['sync', 1],
    ['sync', 2]
  ] as const)('ordnet die Ablehnung nach %s der Revision %i zu', async (refresh, revision) => {
    const { view, pending } = await delayedPublish()
    const refreshed = { ...view.state, revision }
    view.api.answer(pullRequests.list, () => ({ value: refreshed }))
    view.api.answer(pullRequests.sync, () => ({ value: refreshed }))
    await view.store[refresh]()
    await flushPromises()
    expect(view.store.snapshot?.revision).toBe(revision)
    pending.resolve(failure)
    await flushPromises()
    expect(view.store.saving || view.store.loading || view.store.syncing).toBe(false)
    const detail = `${words.errors.damaged} · ${words.damage.reasons['not-kept']} (1.10): ${file}`
    expect(view.wrapper.findAll('[role=alert]').map((one) => one.text())).toEqual([
      revision === 1 ? detail : words.errors.stale
    ])
  })

  it('hält die Details nach einem Reiterwechsel im selben PR fest', async () => {
    const { view, pending } = await delayedPublish()
    view.store.tab = 'changes'
    await flushPromises()
    pending.resolve(failure)
    await flushPromises()
    const alerts = view.wrapper.findAll('[role=alert]')
    expect(alerts).toHaveLength(1)
    expect(alerts[0]!.text()).toContain(`(1.10): ${file}`)
    expect(alerts[0]!.element.closest('form, .pr-panel')).toBeNull()
  })

  it.each([false, true])('verwirft eine verspätete Ablehnung nach PR-Wechsel (zurück: %s)', async (back) => {
    const { view, pending } = await delayedPublish()
    view.store.open('pr-pdf')
    if (back) view.store.open(pr.id)
    await flushPromises()
    pending.resolve(failure)
    await flushPromises()
    expect(view.wrapper.find('[role=alert]').exists()).toBe(false)
    expect(view.wrapper.text()).not.toContain(file)
  })
})
