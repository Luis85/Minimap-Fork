/** Vor dem Löschen und beim Beenden braucht der Nutzer den noch ungesicherten Link (release/08). */
import { flushPromises } from '@vue/test-utils'
import { afterEach, expect, it } from 'vitest'
import { contract } from '@src/shared/contract'
import { refOf } from '@src/shared/feedback'
import { feedback as de } from '@src/shared/i18n/de/feedback'
import { unmountLeftovers } from '@tests/unit/mount'
import { issue, unclear } from '../../stores/feedback.testutil'
import { openDialog } from './feedback-dialog.testutil'

afterEach(unmountLeftovers)

async function withLink() {
  const dialog = await openDialog(unclear)
  dialog.api.answer(contract.feedback.read, () => ({ value: unclear, unsaved: { issue } }))
  await dialog.select(unclear)
  expect(dialog.wrapper.text()).toContain(de.receipt)
  return dialog
}

it('warnt beim Löschen eines offenen Versuchs auch ohne bekannten Link', async () => {
  const { wrapper, click, select, api } = await openDialog(unclear)
  await select(unclear)
  await click(de.remove)
  const question = wrapper.get('[role="alertdialog"]')
  expect(question.text()).toContain(de.keepUnknown)
  expect(question.attributes('aria-modal')).toBe('true')
  expect(wrapper.get('header').attributes('inert')).toBeDefined()
  await click(de.cancel)
  expect(api.feedback.remove).not.toHaveBeenCalled()
  expect(wrapper.get('header').attributes('inert')).toBeUndefined()
})

it('lässt nur die sichtbare Nummer bestätigen, bevor ein ungesicherter Link gelöscht wird', async () => {
  const { wrapper, click, api, button } = await withLink()
  api.answer(contract.feedback.remove, () => ({ value: true }))
  await click(de.remove)
  const question = wrapper.get('[role="alertdialog"]')
  expect(question.text()).toContain(de.keepIssue)
  expect(question.get('a').text()).toBe('Issue #42')
  expect(question.get('a').attributes('href')).toBe(issue.url)
  expect(document.activeElement).toBe(button(de.cancel).element)
  await question.get('a').trigger('click')
  expect(api.app.openExternal).toHaveBeenCalledExactlyOnceWith({ url: issue.url })
  const stale = button(de.removeQuestion).element
  await click(de.cancel)
  await click(de.remove)
  stale.click()
  await flushPromises()
  expect(api.feedback.remove).not.toHaveBeenCalled()
  await click(de.removeQuestion)
  expect(api.feedback.remove).toHaveBeenCalledExactlyOnceWith({
    registration: 7,
    ref: refOf(unclear),
    confirmedIssue: issue.number
  })
  expect(api.feedback.publish).not.toHaveBeenCalled()
})

it('erklärt nach dem Entwurfswechsel den verhinderten Abgang und verlangt die Bestätigung am Link', async () => {
  const { wrapper, click, api, button } = await withLink()
  await click(de.create)
  api.emit('app.leaveRequested', 42)
  await flushPromises()
  expect(api.app.answerLeave).toHaveBeenCalledExactlyOnceWith({ requestId: 42, allowed: false })
  expect(wrapper.text()).toContain(de.pendingStay)
  await click(de.close)
  const question = wrapper.get('[role="alertdialog"]')
  expect(question.text()).toContain(de.pendingWarning)
  expect(question.get('a').attributes('href')).toBe(issue.url)
  expect(document.activeElement).toBe(button(de.cancel).element)
  await click(de.cancel)
  expect(api.feedback.close).not.toHaveBeenCalled()
  await click(de.close)
  await click(de.pendingClose)
  expect(api.feedback.close).toHaveBeenCalledExactlyOnceWith({ registration: 7 })
  expect(api.feedback.remove).not.toHaveBeenCalled()
  expect(wrapper.emitted('close')).toHaveLength(1)
})
