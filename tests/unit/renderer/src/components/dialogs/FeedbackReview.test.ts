/** Die ausdrückliche Auswahl nach einem unbestätigten Versand im echten Feedback-Dialog (release/08). */
import { flushPromises } from '@vue/test-utils'
import { afterEach, expect, it } from 'vitest'
import { setLanguage } from '@src/renderer/src/composables/use-i18n'
import { contract } from '@src/shared/contract'
import { refOf, type FeedbackCandidate } from '@src/shared/feedback'
import { unmountLeftovers } from '@tests/unit/mount'
import { draft, hit, issue, mine, none, preview, published, review, unclear } from '../../stores/feedback.testutil'
import { openDialog } from './feedback-dialog.testutil'

const search = 'Issue auf GitHub suchen'
const unconfirmed = 'GitHub hat das Erstellen nicht bestätigt.'
const chooseMine = 'Das ist meine Meldung'
const release = 'Keine davon ist meine'
const issues = 'https://github.com/MichaelKayos/Minimap/issues'

afterEach(unmountLeftovers)

function candidate(number: number, fields: Partial<FeedbackCandidate> = {}): FeedbackCandidate {
  return { ...hit, number, url: `${issues}/${number}`, ...fields }
}

async function showReview(offer = review) {
  const dialog = await openDialog(unclear)
  dialog.api.answer(contract.feedback.reconcile, () => ({ ok: true, value: { draft: unclear, review: offer } }))
  await dialog.select(unclear)
  await dialog.click(search)
  expect(dialog.api.feedback.reconcile).toHaveBeenCalledExactlyOnceWith(refOf(unclear))
  return dialog
}

function rowOf(root: Element, hit: FeedbackCandidate) {
  const link = root.querySelector(`a[href="${hit.url}"]`)
  expect(link?.textContent?.trim()).toBe(`Issue #${hit.number}`)
  const row = link!.closest('li')
  expect(row, hit.url).not.toBeNull()
  return row!
}

async function mouseClick(button: HTMLButtonElement, detail: number) {
  button.dispatchEvent(new MouseEvent('click', { bubbles: true, detail }))
  await flushPromises()
}

it('zeigt einzelne Treffer mit Datum und legt den Fokus auf die Überschrift der Auswahl', async () => {
  const candidates = [
    hit,
    candidate(43, { assigned: true, exact: false, createdAt: hit.createdAt + 1_000 }),
    candidate(44, { own: false, login: 'mia', createdAt: hit.createdAt + 2_000 }),
    candidate(45, { own: false, createdAt: hit.createdAt + 3_000 })
  ]
  const { wrapper, button } = await showReview({ ...review, candidates })
  expect(wrapper.text()).toContain(unconfirmed)
  expect(button(search).element.disabled).toBe(false)
  const rows = candidates.map((hit) => rowOf(wrapper.element, hit))
  expect(wrapper.findAll('[aria-labelledby="feedback-review-title"] li')).toHaveLength(candidates.length)
  expect(new Set(rows).size).toBe(candidates.length)
  expect(rows.map((row) => row.querySelector('time')?.getAttribute('datetime'))).toEqual(
    candidates.map(({ createdAt }) => new Date(createdAt).toISOString())
  )
  const date = new Intl.DateTimeFormat('de-DE', { dateStyle: 'medium', timeStyle: 'medium' })
  expect(rows.map((row) => row.querySelector('time')?.textContent)).toEqual(
    candidates.map(({ createdAt }) => date.format(createdAt))
  )
  const [own, assigned, foreign, anonymous] = rows
  if (!own || !assigned || !foreign || !anonymous) throw new Error('Die Liste muss alle vier Treffer enthalten')
  expect(own.textContent).toContain('Wortgleicher Text')
  expect(assigned.textContent).not.toContain('Wortgleicher Text')
  expect(assigned.textContent).toContain('Schon einer anderen Rückmeldung zugeordnet')
  expect(foreign.textContent).toContain('Wortgleicher Text')
  expect(foreign.textContent).toContain('@mia')
  expect(anonymous.textContent).not.toContain('@')
  expect(own.contains(button(chooseMine).element)).toBe(true)
  expect([assigned, foreign, anonymous].map((row) => row.textContent).join(' ')).not.toContain(chooseMine)
  expect(document.activeElement).toBe(wrapper.get('h3[tabindex="-1"]').element)
})

it('warnt auch bei leerer Liste vor doppeltem Versand und verlinkt die GitHub-Issue-Liste', async () => {
  const { wrapper, button } = await showReview({ ...review, candidates: [] })
  expect(wrapper.text()).toContain('Kein passendes Issue gefunden')
  expect(wrapper.text()).toMatch(/doppelt/i)
  expect(wrapper.get(`a[href="${issues}"]`).isVisible()).toBe(true)
  expect(button(release).element.disabled).toBe(false)
})

it('bietet bei fehlender GitHub-Zeit keine Freigabe an', async () => {
  const { wrapper, button } = await showReview({ ...review, canRelease: false, timeUnknown: true })
  expect(wrapper.text()).not.toContain(release)
  expect(wrapper.get(`a[href="${issues}"]`).isVisible()).toBe(true)
  expect(button(chooseMine).element.disabled).toBe(false)
})

it('bietet nach geänderten GitHub-Treffern die erneute Suche am unveränderten Versuch an', async () => {
  const { api, wrapper, click, button } = await showReview()
  api.answer(contract.feedback.reconcile, () => ({ reason: 'feedback-changed' }))
  await click(chooseMine)
  expect(wrapper.get('[role="alert"]').text()).toContain('Suche erneut auf GitHub')
  expect(wrapper.text()).not.toContain('In einem anderen Fenster')
  expect(button(search).element.disabled).toBe(false)
  expect(api.feedback.publish).not.toHaveBeenCalled()
  expect(api.feedback.save).not.toHaveBeenCalled()
})

it('zeigt nach einer Freigabe im anderen Fenster die gespeicherte Fassung ohne neuen Entwurf an', async () => {
  const { api, wrapper, click, button, description } = await showReview()
  const released = { ...draft, revision: unclear.revision + 1 }
  api.answer(contract.feedback.reconcile, () => ({ reason: 'feedback-changed' }))
  api.answer(contract.feedback.read, () => ({ value: released }))

  await click(chooseMine)

  expect(api.feedback.reconcile).toHaveBeenLastCalledWith({ ...refOf(unclear), decision: mine })
  expect(api.feedback.read).toHaveBeenNthCalledWith(2, { registration: 7, id: released.id })
  expect(description().element.value).toBe(released.fields.description)
  expect(description().element.disabled).toBe(false)
  expect(button('Als neuen Entwurf sichern')).toBeUndefined()
  expect(api.feedback.publish).not.toHaveBeenCalled()
  expect(api.feedback.save).not.toHaveBeenCalled()
  expect(wrapper.get('[role="alert"]').text()).toBe(
    'Ein anderes Fenster hat den Entwurf geändert. Du siehst jetzt die gespeicherte Fassung.'
  )

  setLanguage('en')
  await flushPromises()
  expect(wrapper.get('[role="alert"]').text()).toBe(
    'Another window changed this draft. You’re now viewing the saved version.'
  )
})

it('empfiehlt bei fehlender Anmeldung während der Suche keine unmögliche Vorschau', async () => {
  const { api, wrapper, select, click, button } = await openDialog(unclear)
  api.answer(contract.feedback.reconcile, () => ({ reason: 'signed-out' }))
  await select(unclear)
  await click(search)
  const help = wrapper.get('[role="alert"]').text()
  expect(help).toContain('gh auth login --hostname github.com')
  expect(help).toContain('suche das Issue erneut')
  expect(help).not.toContain('Vorschau')
  expect(button(search).element.disabled).toBe(false)
  expect(api.feedback.publish).not.toHaveBeenCalled()
  setLanguage('en')
  await flushPromises()
  const english = wrapper.get('[role="alert"]').text()
  expect(english).toContain('gh auth login --hostname github.com')
  expect(english).toContain('search for the issue again')
  expect(english).not.toContain('preview')
})

it('bindet Klicks an die sichtbare Auswahl und ignoriert Mehrfachklicks', async () => {
  const { api, wrapper, button, click } = await showReview()
  expect(wrapper.text()).toContain(release)
  const former = button(chooseMine).element
  const another = candidate(43, { exact: false })
  const fresh = { ...review, token: '28641b7f-0147-4ab1-b68c-cd3ee037c3be', candidates: [hit, another] }
  api.answer(contract.feedback.reconcile, () => ({ ok: true, value: { draft: unclear, review: fresh } }))

  await mouseClick(button(release).element, 2)
  expect(api.feedback.reconcile).toHaveBeenCalledOnce()
  await click(release)
  expect(api.feedback.reconcile).toHaveBeenNthCalledWith(2, { ...refOf(unclear), decision: none })
  expect(wrapper.text()).toContain('Die Liste hat sich geändert')
  expect(wrapper.text()).toContain(unconfirmed)

  const current = rowOf(wrapper.element, another).querySelector('button')!
  expect(current.textContent?.trim()).toBe(chooseMine)
  await mouseClick(former, 1)
  await mouseClick(current, 2)
  expect(api.feedback.reconcile).toHaveBeenCalledTimes(2)
  const { number, url } = another
  api.answer(contract.feedback.reconcile, () => ({
    ok: true,
    value: { draft: { ...published, status: { kind: 'published', post: preview.post, issue: { number, url } } } }
  }))
  await mouseClick(current, 1)

  expect(api.feedback.reconcile).toHaveBeenCalledTimes(3)
  expect(api.feedback.reconcile).toHaveBeenLastCalledWith({
    ...refOf(unclear),
    decision: { kind: 'mine', number: another.number, token: fresh.token }
  })
  expect(wrapper.get(`a[href="${another.url}"]`).text()).toBe('Issue #43')
  expect(wrapper.text()).not.toContain(unconfirmed)
  expect(wrapper.find(`a[href="${issue.url}"]`).exists()).toBe(false)
  expect(api.feedback.publish).not.toHaveBeenCalled()
})
