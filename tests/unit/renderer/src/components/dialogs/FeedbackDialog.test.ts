/** Rückfragen, Tastatur und Zustimmung zur öffentlichen Rückmeldung im echten Dialog (release/08). */
import { flushPromises } from '@vue/test-utils'
import { afterEach, expect, it } from 'vitest'
import { nextTick } from 'vue'
import { setLanguage } from '@src/renderer/src/composables/use-i18n'
import { useShownSurfacesStore } from '@src/renderer/src/composables/use-shown-surface'
import { contract } from '@src/shared/contract'
import { refOf } from '@src/shared/feedback'
import { feedback as de } from '@src/shared/i18n/de/feedback'
import { feedback as en } from '@src/shared/i18n/en/feedback'
import { deferred } from '@tests/support/deferred'
import { unmountLeftovers } from '@tests/unit/mount'
import { draft, issue, mine, none, preview, published, review, unclear } from '../../stores/feedback.testutil'
import { openDialog } from './feedback-dialog.testutil'

afterEach(unmountLeftovers)

it('fokussiert den Titel und erklärt die gesperrte Vorschau in beiden Sprachen', async () => {
  const { wrapper, title, button, api } = await openDialog()
  expect(document.activeElement).toBe(title().element)
  expect(wrapper.text()).toContain(de.heading)
  expect(wrapper.text()).toContain(de.incomplete)
  expect(button(de.preview).element.disabled).toBe(true)

  setLanguage('en')
  await nextTick()
  expect(wrapper.text()).toContain(en.heading)
  expect(wrapper.text()).toContain(en.incomplete)
  expect(button(en.preview).element.disabled).toBe(true)
  expect(button(en.close).attributes('aria-label')).toBe(en.close)
  expect(api.feedback.preview).not.toHaveBeenCalled()
})

it('meldet den sichtbaren Dialog bis zum Aushängen für den Schutz vor Bildschirmaufnahmen', async () => {
  const { wrapper, pinia } = await openDialog(draft)
  const { surfaces, privateSurfaces } = useShownSurfacesStore(pinia)
  expect([...surfaces.values()].some((surface) => 'root' in surface && surface.root === undefined)).toBe(true)
  expect(privateSurfaces.size).toBe(1)
  wrapper.unmount()
  expect(surfaces.size).toBe(0)
  expect(privateSurfaces.size).toBe(1)
})

it('öffnet die gewählte Rückmeldung aus der Liste und lässt bei „Neu“ beide Entwürfe bestehen', async () => {
  const other = {
    ...draft,
    id: '60af04b7-610f-4efb-9500-df23925bc3ad',
    updatedAt: Date.UTC(2026, 8, 21),
    fields: { ...draft.fields, title: 'Langsamer Start', description: 'Erst nach dem zweiten Klick.' }
  }
  const { title, description, entry, select, click, api } = await openDialog(draft, other)
  expect(entry(other)!.text()).toContain('2026')
  expect(entry(other)!.text()).toContain(de.draft)
  await select(other)
  expect(description().element.value).toBe(other.fields.description)
  await select(draft)
  expect(title().element.value).toBe(draft.fields.title)
  expect(description().element.value).toBe(draft.fields.description)
  await click(de.create)
  expect(title().element.value).toBe('')
  expect(description().element.value).toBe('')
  expect(entry(other)).toBeDefined()
  expect(entry(draft)).toBeDefined()
  expect(api.feedback.save).not.toHaveBeenCalled()
})

it('stellt den Fokus nach Abbruch zurück und löscht erst nach ausdrücklicher Bestätigung', async () => {
  const { wrapper, api, select, button, click, entry, title } = await openDialog(draft)
  api.answer(contract.feedback.remove, () => ({ value: true }))
  await select(draft)
  await click(de.remove)
  expect(wrapper.text()).toContain(de.confirmRemove)
  expect(document.activeElement).toBe(button(de.cancel).element)
  await click(de.cancel)
  expect(document.activeElement).toBe(button(de.remove).element)
  expect(title().element.value).toBe(draft.fields.title)
  await click(de.remove)
  expect(api.feedback.remove).not.toHaveBeenCalled()
  await click(de.removeQuestion)
  expect(api.feedback.remove).toHaveBeenCalledExactlyOnceWith({ registration: 7, ref: refOf(draft) })
  expect(entry(draft)).toBeUndefined()
  expect(title().element.value).toBe('')
})

it('wartet beim Schließen auf die Bestätigung der letzten Eingabe', async () => {
  const { api, title, click, wrapper } = await openDialog()
  const saving = deferred<void>()
  api.answer(contract.feedback.save, async ({ edit }) => {
    await saving.promise
    return { value: { ...draft, fields: edit.fields } }
  })
  await title().setValue('Noch in Arbeit')
  await click(de.close)
  expect(api.feedback.save).toHaveBeenCalledOnce()
  expect(api.feedback.close).not.toHaveBeenCalled()
  expect(wrapper.emitted('close')).toBeUndefined()
  saving.resolve()
  await flushPromises()
  expect(api.feedback.close).toHaveBeenCalledExactlyOnceWith({ registration: 7 })
  expect(wrapper.emitted('close')).toHaveLength(1)
})

it('holt das Fenster mit ungesichertem Text nur beim Beenden nach vorn, nie bei der stillen Prüfung', async () => {
  const { wrapper, api, title, click } = await openDialog()
  api.answer(contract.clipboard.writeText, () => ({ ok: true }))
  const long = 'a'.repeat(257)
  await title().setValue(long)
  api.emit('app.unsavedQuestion', 1)
  await flushPromises()
  expect(api.app.answerUnsaved).toHaveBeenCalledExactlyOnceWith({ requestId: 1, unsaved: true })
  expect(api.app.focusWindow).not.toHaveBeenCalled()
  api.emit('app.leaveRequested', 2)
  await flushPromises()
  expect(api.app.answerLeave).toHaveBeenCalledExactlyOnceWith({ requestId: 2, allowed: false })
  expect(api.app.focusWindow).toHaveBeenCalledOnce()
  expect(wrapper.text()).toContain(de.staysOpen)
  expect(title().element.value).toBe(long)
  await click(de.copy)
  expect(api.clipboard.writeText).toHaveBeenCalledExactlyOnceWith(expect.stringContaining(long))

  api.answer(contract.feedback.save, ({ edit }) => ({ value: { ...draft, fields: edit.fields } }))
  await title().setValue('Kürzer')
  await flushPromises()
  expect(wrapper.text()).not.toContain(de.staysOpen)
  api.emit('app.leaveRequested', 3)
  await flushPromises()
  expect(api.app.answerLeave).toHaveBeenLastCalledWith({ requestId: 3, allowed: true })
  expect(api.app.focusWindow).toHaveBeenCalledOnce()
})

it('bestätigt die laufende Prüfung vor dem Warten und zeigt nach einem Schreibfehler den Entwurf', async () => {
  const { wrapper, api, title } = await openDialog()
  const saving = deferred<void>()
  api.answer(contract.feedback.save, async () => {
    await saving.promise
    return { reason: 'feedback-storage' }
  })
  await title().setValue('Noch offen')
  api.emit('app.leaveRequested', 1)
  expect(api.app.checkingLeave).toHaveBeenCalledExactlyOnceWith({ requestId: 1 })
  expect(api.app.answerLeave).not.toHaveBeenCalled()
  saving.resolve()
  await flushPromises()
  expect(api.app.answerLeave).toHaveBeenCalledExactlyOnceWith({ requestId: 1, allowed: false })
  expect(api.app.focusWindow).toHaveBeenCalledOnce()
  expect(wrapper.text()).toContain(de.staysOpen)
  expect(title().element.value).toBe('Noch offen')
})

it('zeigt den Grund für den Abbruch beim Beenden auch nach einem späten Konflikt in der Vorschau', async () => {
  const { wrapper, api, select, click, description } = await openDialog(draft)
  await select(draft)
  const checking = deferred<{ reason: 'feedback-changed' }>()
  api.answer(contract.feedback.preview, () => checking.promise)
  await click(de.preview)
  api.emit('app.leaveRequested', 4)
  await flushPromises()
  expect(api.app.answerLeave).toHaveBeenCalledExactlyOnceWith({ requestId: 4, allowed: true })
  expect(api.app.focusWindow).not.toHaveBeenCalled()

  api.answer(contract.feedback.read, () => ({
    value: { ...draft, revision: 2, fields: { ...draft.fields, description: 'Neu in Fenster B' } }
  }))
  checking.resolve({ reason: 'feedback-changed' })
  await flushPromises()
  expect(api.app.answerLeave).toHaveBeenLastCalledWith({ requestId: 4, allowed: false })
  expect(api.app.focusWindow).toHaveBeenCalledOnce()
  expect(wrapper.text()).toContain(de.staysOpen)
  expect(description().element.value).toBe(draft.fields.description)
  expect(api.feedback.publish).not.toHaveBeenCalled()
})

it('fragt nach einem Speicherfehler bei Esc nach und behält die Eingabe bis zum Verwerfen', async () => {
  const { wrapper, api, description, click, select } = await openDialog(draft)
  api.answer(contract.feedback.save, () => ({ reason: 'feedback-storage' }))
  await select(draft)
  const text = 'Nur im Fenster vorhanden\nNoch nicht gesichert.'
  await description().setValue(text)
  await flushPromises()
  expect(wrapper.text()).toContain(de.errors['feedback-storage'])
  await wrapper.get('dialog').trigger('cancel')
  await flushPromises()
  expect(wrapper.text()).toContain(de.discardQuestion)
  await click(de.cancel)
  expect(description().element.value).toBe(text)
  expect(wrapper.emitted('close')).toBeUndefined()
  expect(api.feedback.close).not.toHaveBeenCalled()
  await click(de.close)
  await click(de.discard)
  expect(api.feedback.close).toHaveBeenCalledExactlyOnceWith({ registration: 7 })
  expect(wrapper.emitted('close')).toHaveLength(1)
  expect(api.feedback.remove).not.toHaveBeenCalled()
})

it('zeigt den genauen Wortlaut samt Konto und Ziel und bestätigt nur diese Vorschau einmal', async () => {
  const { wrapper, api, click, select, button, entry } = await openDialog(draft)
  // Abweichend vom lokalen Entwurf, damit ein erneutes Zusammensetzen im Fenster auffällt.
  const post = {
    ...preview.post,
    title: 'Größe für „@name“ & <Fenster>',
    body: '## Problem\n\nÖffne "Ansicht" & <Liste>.\n  Zweite Zeile für @name.\n'
  }
  api.answer(contract.feedback.preview, () => ({ ok: true, value: { token: preview.token, post } }))
  api.answer(contract.feedback.publish, () => ({
    ok: true,
    value: { draft: { ...published, status: { kind: 'published', post, issue } } }
  }))
  await select(draft)
  expect(wrapper.text()).not.toContain(de.publish)
  await click(de.preview)
  expect(wrapper.text()).toContain(de.publicNote)
  expect(wrapper.text()).toContain('MichaelKayos/Minimap')
  expect(wrapper.text()).toContain('@' + post.author.login)
  expect(wrapper.findAll('h1,h2,h3,h4,h5,h6').map((item) => item.element.textContent)).toContain(post.title)
  expect(wrapper.findAll('*').some((item) => item.element.textContent === post.body && item.isVisible())).toBe(true)
  expect(api.feedback.publish).not.toHaveBeenCalled()
  const send = button(de.publish).element
  send.click()
  send.click()
  await flushPromises()
  expect(api.feedback.publish).toHaveBeenCalledExactlyOnceWith({ ...refOf(draft), token: preview.token })
  expect(wrapper.get('a[href="' + issue.url + '"]').text()).toContain('#42')
  expect(entry(draft)!.text()).toContain(de.published)
  expect(wrapper.text()).not.toContain(de.publish)
})

it('wertet den zweiten Klick auf die Vorschau nicht als Zustimmung aus', async () => {
  const { api, click, select, button } = await openDialog(draft)
  api.answer(contract.feedback.preview, () => ({ ok: true, value: preview }))
  api.answer(contract.feedback.publish, () => ({ ok: true, value: { draft: published } }))
  await select(draft)
  await click(de.preview)
  const send = button(de.publish).element
  send.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 2 }))
  await flushPromises()
  expect(api.feedback.publish).not.toHaveBeenCalled()
  send.click()
  await flushPromises()
  expect(api.feedback.publish).toHaveBeenCalledExactlyOnceWith({ ...refOf(draft), token: preview.token })
})

it('behält nach nativem Schließen während der Rückfrage ungesicherten Text erreichbar', async () => {
  const { api, wrapper, title, button, click } = await openDialog()
  const long = 'a'.repeat(257)
  await title().setValue(long)
  await click(de.close)
  expect(button(de.cancel).element).toBe(document.activeElement)
  const dialog = wrapper.get('dialog').element as HTMLDialogElement
  dialog.close()
  dialog.dispatchEvent(new Event('close'))
  await flushPromises()
  expect(dialog.open).toBe(true)
  expect(title().element.value).toBe(long)
  expect(wrapper.emitted('close')).toBeUndefined()
  expect(api.feedback.close).not.toHaveBeenCalled()
  await click(de.cancel)
  api.answer(contract.feedback.save, ({ edit }) => ({ value: { ...draft, fields: edit.fields } }))
  await title().setValue('Fehlerfrei')
  await flushPromises()
  expect(api.feedback.save).toHaveBeenCalledOnce()
  expect(wrapper.text()).toContain(de.saved)
})

it('markiert bei einem Fehler der Zwischenablage den ganzen Vorschautext zum Kopieren', async () => {
  const { wrapper, api, click, select } = await openDialog(draft)
  api.answer(contract.feedback.preview, () => ({ ok: true, value: preview }))
  api.answer(contract.clipboard.writeText, () => ({ ok: false }))
  await select(draft)
  await click(de.preview)
  await click(de.copy)
  const manual = wrapper.get<HTMLTextAreaElement>('textarea[readonly]').element
  expect(wrapper.text()).toContain(de.copyFailed)
  expect(document.activeElement).toBe(manual)
  expect(manual.value).toBe(preview.post.title + '\n\n' + preview.post.body)
  expect([manual.selectionStart, manual.selectionEnd]).toEqual([0, manual.value.length])
  expect(api.feedback.publish).not.toHaveBeenCalled()
})

it('erlaubt bei unklarem Versand Kopieren und verlangt nach leerer Suche eine Wahl und neue Vorschau', async () => {
  const { api, wrapper, click, entry, select, button } = await openDialog(unclear)
  api.answer(contract.clipboard.writeText, () => ({ ok: true }))
  api.answer(contract.feedback.reconcile, () => ({
    ok: true,
    value: { draft: unclear, review: { ...review, candidates: [] } }
  }))
  expect(entry(unclear)!.text()).toContain(de.unclear)
  await select(unclear)
  expect(wrapper.text()).toContain(de.unknown)
  const ready = wrapper.findAll('button').filter((item) => !item.element.disabled)
  expect(ready.map((item) => item.text())).not.toContain(de.preview)
  expect(wrapper.text()).not.toContain(de.publish)
  await click(de.copy)
  expect(api.clipboard.writeText).toHaveBeenCalledExactlyOnceWith(preview.post.title + '\n\n' + preview.post.body)
  expect(wrapper.text()).toContain(de.copied)
  expect(api.feedback.reconcile).not.toHaveBeenCalled()
  await click(de.check)
  expect(api.feedback.reconcile).toHaveBeenCalledExactlyOnceWith(refOf(unclear))
  expect(wrapper.text()).toContain(de.notFound)
  expect(wrapper.text()).toContain(de.duplicate)
  expect(button(de.preview)).toBeUndefined()
  const restored = { ...draft, revision: 3 }
  api.answer(contract.feedback.reconcile, () => ({ ok: true, value: { draft: restored } }))
  await click(de.none)
  expect(api.feedback.reconcile).toHaveBeenLastCalledWith({ ...refOf(unclear), decision: none })
  expect(wrapper.text()).toContain(de.released)
  expect(button(de.preview).element.disabled).toBe(false)
  expect(wrapper.text()).not.toContain(de.publish)
  expect(api.feedback.preview).not.toHaveBeenCalled()
  expect(api.feedback.publish).not.toHaveBeenCalled()
  api.answer(contract.feedback.preview, () => ({ ok: true, value: preview }))
  await click(de.preview)
  expect(api.feedback.preview).toHaveBeenCalledExactlyOnceWith(refOf(restored))
  expect(button(de.publish).element.disabled).toBe(false)
  expect(api.feedback.publish).not.toHaveBeenCalled()
})

it('sichert den bei der Vorschau verschwundenen Entwurf erst auf Klick als neuen Entwurf', async () => {
  const { api, wrapper, button, click, description, entry, select } = await openDialog(draft)
  const rescued = { ...draft, id: '7d9bec7c-3600-493d-97fe-517e46daeb3b' }
  api.answer(contract.feedback.preview, () => ({ reason: 'feedback-missing' }))
  api.answer(contract.feedback.save, ({ edit }) => ({ value: { ...rescued, fields: edit.fields } }))
  await select(draft)

  await click(de.preview)

  expect(api.feedback.preview).toHaveBeenCalledExactlyOnceWith(refOf(draft))
  expect(description().element.value).toBe(draft.fields.description)
  expect(wrapper.get('[role="status"]').text()).toBe(de.notSaved)
  expect(wrapper.get('[role="alert"]').text()).toBe(de.errors['feedback-missing'])
  expect(entry(draft)).toBeUndefined()
  expect(wrapper.text()).not.toContain(de.retry)
  expect(button(de.preview).element.disabled).toBe(true)
  expect(api.feedback.save).not.toHaveBeenCalled()

  await click(de.saveAsNew)

  expect(api.feedback.save).toHaveBeenCalledExactlyOnceWith({
    registration: 7,
    sequence: 1,
    edit: { fields: draft.fields }
  })
  expect(wrapper.get('[role="status"]').text()).toBe(de.saved)
  expect(description().element.value).toBe(draft.fields.description)
  expect(button(de.preview).element.disabled).toBe(false)
  api.answer(contract.feedback.preview, () => ({ ok: true, value: preview }))
  await click(de.preview)
  expect(api.feedback.preview).toHaveBeenNthCalledWith(2, refOf(rescued))
  expect(button(de.publish).element.disabled).toBe(false)
  expect(api.feedback.publish).not.toHaveBeenCalled()
})

it('sperrt bei einer unlesbaren Konfliktfassung den Entwurf und erlaubt nach erneutem Lesen die Issue-Suche', async () => {
  const { api, wrapper, button, click, title, description, select } = await openDialog(draft)
  await select(draft)
  api.answer(contract.feedback.preview, () => ({ reason: 'feedback-changed' }))
  api.answer(contract.feedback.read, () => ({ reason: 'feedback-storage' }))

  await click(de.preview)

  const read = { registration: 7, id: draft.id }
  expect(api.feedback.preview).toHaveBeenCalledExactlyOnceWith(refOf(draft))
  expect(api.feedback.read).toHaveBeenCalledTimes(2)
  expect(api.feedback.read).toHaveBeenNthCalledWith(2, read)
  expect(title().element.value).toBe(draft.fields.title)
  expect(description().element.value).toBe(draft.fields.description)
  expect(title().element.disabled).toBe(true)
  expect(description().element.disabled).toBe(true)
  const enabled = () =>
    wrapper
      .findAll('button')
      .filter((item) => !item.element.disabled)
      .map((item) => item.text())
  for (const action of [de.remove, de.publish, de.preview, de.retry, de.saveAsNew, de.check]) {
    expect(enabled()).not.toContain(action)
  }

  await click(de.close)
  expect(wrapper.get('[role="alertdialog"]').text()).toContain(de.discardQuestion)
  expect(api.feedback.close).not.toHaveBeenCalled()
  await click(de.cancel)
  expect(description().element.value).toBe(draft.fields.description)
  expect(api.feedback.save).not.toHaveBeenCalled()
  expect(api.feedback.remove).not.toHaveBeenCalled()
  expect(api.feedback.publish).not.toHaveBeenCalled()

  api.answer(contract.feedback.read, () => ({ value: unclear }))
  await click(de.savedDraft)

  expect(api.feedback.read).toHaveBeenCalledTimes(3)
  expect(api.feedback.read).toHaveBeenNthCalledWith(3, read)
  expect(wrapper.text()).toContain(de.unknown)
  expect(button(de.check).element.disabled).toBe(false)
  expect(enabled()).not.toContain(de.preview)
  expect(enabled()).not.toContain(de.publish)
  expect(api.feedback.reconcile).not.toHaveBeenCalled()
  api.answer(contract.feedback.reconcile, () => ({ ok: true, value: { draft: unclear, review } }))
  await click(de.check)
  expect(api.feedback.reconcile).toHaveBeenCalledExactlyOnceWith(refOf(unclear))
  expect(wrapper.text()).toContain(de.unknown)
  api.answer(contract.feedback.reconcile, () => ({ ok: true, value: { draft: published } }))
  await click(de.mine)
  expect(api.feedback.reconcile).toHaveBeenLastCalledWith({ ...refOf(unclear), decision: mine })
  expect(wrapper.get('a[href="' + issue.url + '"]').text()).toContain('#42')
  expect(api.feedback.publish).not.toHaveBeenCalled()
  expect(api.feedback.save).not.toHaveBeenCalled()
})

it('zieht die Verwerfensfrage zurück, wenn beim Nachlesen doch schon alles veröffentlicht ist', async () => {
  const { api, wrapper, click, select } = await openDialog(draft)
  await select(draft)
  const latest = deferred<{ value: typeof published }>()
  api.answer(contract.feedback.preview, () => ({ reason: 'feedback-changed' }))
  api.answer(contract.feedback.read, () => latest.promise)
  await click(de.preview)
  await click(de.close)
  expect(wrapper.get('[role="alertdialog"]').text()).toContain(de.discardQuestion)
  latest.resolve({ value: published })
  await flushPromises()
  expect(wrapper.find('[role="alertdialog"]').exists()).toBe(false)
  expect(wrapper.get('a').attributes('href')).toBe(issue.url)
  expect(wrapper.emitted('close')).toBeUndefined()
  expect(api.feedback.remove).not.toHaveBeenCalled()
  expect(api.feedback.publish).not.toHaveBeenCalled()
})

it('lässt beim Sichern des eigenen Texts als neuen Entwurf die Fassung des anderen Fensters bestehen', async () => {
  const { api, wrapper, click, description, entry, select } = await openDialog(draft)
  const foreign = {
    ...draft,
    revision: draft.revision + 1,
    fields: { ...draft.fields, title: 'Aus dem zweiten Fenster', description: 'Dort bearbeiteter Text' }
  }
  const rescued = { ...draft, id: '7d9bec7c-3600-493d-97fe-517e46daeb3b' }
  await select(draft)
  api.answer(contract.feedback.preview, () => ({ reason: 'feedback-changed' }))
  api.answer(contract.feedback.read, () => ({ value: foreign }))
  api.answer(contract.feedback.save, ({ edit }) => ({ value: { ...rescued, fields: edit.fields } }))

  await click(de.preview)

  expect(api.feedback.read).toHaveBeenNthCalledWith(2, { registration: 7, id: foreign.id })
  expect(wrapper.get('[role="status"]').text()).toBe(de.notSaved)
  expect(description().element.value).toBe(draft.fields.description)
  expect(entry(foreign)!.text()).toContain(foreign.fields.title)
  expect(api.feedback.save).not.toHaveBeenCalled()

  await click(de.saveAsNew)

  expect(api.feedback.save).toHaveBeenCalledExactlyOnceWith({
    registration: 7,
    sequence: 1,
    edit: { fields: draft.fields }
  })
  expect(entry(rescued)!.attributes('aria-current')).toBe('true')
  await select(foreign)
  expect(entry(foreign)!.attributes('aria-current')).toBe('true')
  expect(description().element.value).toBe(foreign.fields.description)
  expect(api.feedback.save).toHaveBeenCalledOnce()
  expect(api.feedback.remove).not.toHaveBeenCalled()
  expect(api.feedback.publish).not.toHaveBeenCalled()
})
