/** Der Feedback-Dialog mit echten Eingabefeldern und Antworten am Fenstervertrag. */
import { flushPromises } from '@vue/test-utils'
import FeedbackDialog from '@src/renderer/src/components/dialogs/FeedbackDialog.vue'
import { summaryOf } from '@src/renderer/src/frame/feedback'
import { contract } from '@src/shared/contract'
import type { FeedbackDraft } from '@src/shared/feedback'
import { fakeApi } from '@tests/unit/api-module'
import { mountWithApp } from '@tests/unit/mount'

export async function openDialog(...rows: FeedbackDraft[]) {
  const api = fakeApi()
  api.answer(contract.feedback.open, () => ({
    value: { registration: 7, version: '1.2.3', drafts: rows.map(summaryOf) }
  }))
  api.answer(contract.feedback.close, () => true)
  api.answer(contract.feedback.read, ({ id }) => {
    const row = rows.find((item) => item.id === id)
    return row ? { value: row } : { reason: 'feedback-missing' }
  })
  const { wrapper, pinia } = mountWithApp(FeedbackDialog, { api, attach: true })
  await flushPromises()

  const title = () => wrapper.get<HTMLInputElement>('input[type="text"]')
  const description = () => wrapper.get<HTMLTextAreaElement>('textarea[required]')
  const entry = (row: FeedbackDraft) => wrapper.findAll('button').find((item) => item.text().includes(row.fields.title))
  const button = (label: string) =>
    wrapper.findAll('button').find((item) => item.text() === label || item.attributes('aria-label') === label)!
  async function click(label: string) {
    const action = button(label).element
    action.focus()
    action.click()
    await flushPromises()
  }
  async function select(row: FeedbackDraft) {
    await entry(row)!.trigger('click')
    await flushPromises()
  }
  return { wrapper, api, pinia, title, description, button, click, entry, select }
}
