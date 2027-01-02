/** Der Feedback-Dialog behält den Wortlaut, wenn ein anderes Fenster den Eintrag aus dem Profil löscht (release/08). */
import { afterEach, expect, it } from 'vitest'
import { summaryOf } from '@src/renderer/src/frame/feedback'
import { contract } from '@src/shared/contract'
import { refOf, type FeedbackDraft } from '@src/shared/feedback'
import { feedback as de } from '@src/shared/i18n/de/feedback'
import { unmountLeftovers } from '@tests/unit/mount'
import { draft, issue, preview, published, unclear } from '../../stores/feedback.testutil'
import { openDialog } from './feedback-dialog.testutil'

afterEach(unmountLeftovers)

const deletedMessage = 'Dieser Eintrag wurde aus dem Profil gelöscht. Du kannst den Text noch kopieren.'
const remaining = {
  ...draft,
  id: '60af04b7-610f-4efb-9500-df23925bc3ad',
  fields: { ...draft.fields, title: 'Langsamer Start', description: 'Erst nach dem zweiten Klick.' }
}
const cases = [
  { name: 'unklarer Versand', row: unclear, action: de.check },
  { name: 'veröffentlichter Eintrag', row: published, action: de.remove },
  { name: 'ungesicherter Issue-Link', row: unclear, action: de.saveLink }
]

type Dialog = Awaited<ReturnType<typeof openDialog>>

async function selectInSecondWindow({ row, action }: (typeof cases)[number]) {
  const dialog = await openDialog(row, remaining)
  const { api, button, click, entry, select, wrapper } = dialog
  await select(row)
  if (action === de.saveLink) {
    api.answer(contract.feedback.reconcile, () => ({ ok: true, value: { draft: unclear, unsaved: { issue } } }))
    await click(de.check)
    expect(wrapper.text()).toContain(de.receipt)
  }
  expect(entry(row)!.attributes('aria-current')).toBe('true')
  expect(button(action).element.disabled).toBe(false)
  expect(button(de.remove).element.disabled).toBe(false)
  expect(wrapper.text()).not.toContain(deletedMessage)
  api.answer(contract.clipboard.writeText, () => ({ ok: true }))
  return dialog
}

async function expectCopyOnly({ api, button, click, entry, wrapper }: Dialog, row: FeedbackDraft) {
  expect(entry(row)).toBeUndefined()
  expect.soft(wrapper.text()).toContain(deletedMessage)
  expect.soft(wrapper.text()).not.toContain(de.errors['feedback-missing'])
  for (const action of [de.check, de.remove, de.saveLink, de.saveAsNew, de.publish]) {
    expect.soft(button(action), action).toBeUndefined()
  }
  await click(de.copy)
  expect(api.clipboard.writeText).toHaveBeenCalledExactlyOnceWith(preview.post.title + '\n\n' + preview.post.body)
  expect(wrapper.text()).toContain(de.copied)
  expect(api.feedback.save).not.toHaveBeenCalled()
  expect(api.feedback.publish).not.toHaveBeenCalled()
}

it.each(cases)('behält nach Listenaktualisierung nur die Kopie der gelöschten Rückmeldung ($name)', async (variant) => {
  const dialog = await selectInSecondWindow(variant)
  const { api, click, description, entry, select, title, wrapper } = dialog
  const checksBefore = api.feedback.reconcile.mock.calls.length
  // Fenster A hat den Eintrag gelöscht. Das Profil liefert Fenster B nur noch den anderen Entwurf.
  api.answer(contract.feedback.list, () => ({ value: [summaryOf(remaining)] }))
  await click(de.refresh)

  expect(api.feedback.list).toHaveBeenCalledExactlyOnceWith({ registration: 7 })
  await expectCopyOnly(dialog, variant.row)
  expect(api.feedback.reconcile).toHaveBeenCalledTimes(checksBefore)
  expect(api.feedback.remove).not.toHaveBeenCalled()

  await select(remaining)
  expect(entry(remaining)!.attributes('aria-current')).toBe('true')
  expect(description().element.value).toBe(remaining.fields.description)
  expect(wrapper.text()).not.toContain(deletedMessage)
  await click(de.create)
  expect(title().element.value).toBe('')
  expect(description().element.value).toBe('')
  expect(title().element.disabled).toBe(false)
  expect(entry(remaining)).toBeDefined()
  expect(api.feedback.save).not.toHaveBeenCalled()
  expect(api.feedback.publish).not.toHaveBeenCalled()
})

it.each(cases)(
  'behält nach der Antwort auf eine Aktion nur die Kopie der gelöschten Rückmeldung ($name)',
  async (variant) => {
    const dialog = await selectInSecondWindow(variant)
    const { api, click, title, wrapper } = dialog
    const { action, row } = variant
    if (action === de.remove) {
      api.answer(contract.feedback.remove, () => ({ reason: 'feedback-missing' }))
      await click(de.remove)
      expect(wrapper.get('[role="alertdialog"]').text()).toContain(de.confirmRemove)
      expect(api.feedback.remove).not.toHaveBeenCalled()
      await click(de.removeQuestion)
      expect(api.feedback.remove).toHaveBeenCalledExactlyOnceWith({ registration: 7, ref: refOf(row) })
      expect(api.feedback.reconcile).not.toHaveBeenCalled()
    } else {
      const checksBefore = api.feedback.reconcile.mock.calls.length
      api.answer(contract.feedback.reconcile, () => ({ reason: 'feedback-missing' }))
      await click(action)
      expect(api.feedback.reconcile).toHaveBeenCalledTimes(checksBefore + 1)
      expect(api.feedback.reconcile).toHaveBeenLastCalledWith(refOf(row))
      expect(api.feedback.remove).not.toHaveBeenCalled()
    }
    expect(api.feedback.list).not.toHaveBeenCalled()
    await expectCopyOnly(dialog, row)

    await click(de.create)
    expect(title().element.value).toBe('')
    expect(title().element.disabled).toBe(false)
    expect(wrapper.text()).not.toContain(deletedMessage)
    expect(api.feedback.save).not.toHaveBeenCalled()
    expect(api.feedback.publish).not.toHaveBeenCalled()
  }
)
