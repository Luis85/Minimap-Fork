import { useInboxActionDrafts } from '@src/renderer/src/stores/inbox-action-drafts'
import { useViewOpenStore } from '@src/renderer/src/stores/view-open'
import { afterEach, describe, it, expect, vi } from 'vitest'
import { flushPromises, type VueWrapper } from '@vue/test-utils'
import { mountWithApp } from '@tests/unit/mount'
import { message, snapshot } from '@tests/fakes/inbox-snapshot'
import { useInboxStore } from '@src/renderer/src/stores/inbox'
import { useInboxAttentionStore } from '@src/renderer/src/stores/inbox-attention'
import InboxView from '@src/renderer/src/components/agent-inbox/InboxView.vue'

let mounted: VueWrapper | undefined
async function show() {
  const target = message(2)
  const jump = ' [Frage](.minimap/chats/' + target.threadId + '/' + target.id + '.md)'
  const question = {
    from: 'agent:tester',
    to: ['human:owner'],
    question: {
      reason: '[Grund](./src/reason.ts)' + jump,
      recommendation: 'Bevorzugt **A**',
      waiting: ['Prüfer'],
      options: ['A', 'B']
    }
  }
  const first = message(1, { ...question, body: '**Freigabe** für `test.ts`? [Datei](./test.ts)' + jump })
  const second = message(2, { ...question, kind: 'decision_request' })
  const answer = vi.fn().mockResolvedValue({ ok: true, id: message(3).id })
  const { wrapper, pinia, api } = mountWithApp(InboxView, {
    api: { inbox: { list: vi.fn().mockResolvedValue(snapshot([first, second])), answerQuestion: answer } }
  })
  mounted = wrapper
  useInboxStore(pinia).follow()
  await flushPromises()
  const one = wrapper.get('[data-inbox-message="' + first.id + '"]')
  const two = wrapper.get('[data-inbox-message="' + second.id + '"]')
  return { wrapper, pinia, api, one, two, first, second, answer, attention: useInboxAttentionStore(pinia) }
}
afterEach(() => mounted?.unmount())
describe('Aktionen derselben Unterhaltung', () => {
  it('springt nur nach ausdrücklichem Weiter zur zweiten Frage und lässt ihre Entscheidung offen', async () => {
    const { wrapper, one, two, first, second, answer, attention } = await show()
    expect(one.get('dd strong').text()).toBe('A')
    await one.findAll('.options input')[2]!.setValue()
    expect(one.get('.ask-actions>button').attributes('disabled')).toBeDefined()
    await one.get('textarea').setValue('Eigener Vorschlag')
    await one.findAll('.ask-actions>button')[1]!.trigger('click')
    await flushPromises()
    expect(answer).toHaveBeenCalledWith(
      expect.objectContaining({
        messageId: first.id,
        action: { kind: 'answer', option: undefined, note: 'Eigener Vorschlag' }
      })
    )
    expect(attention.continueReview).toBe(true)
    expect(wrapper.get('.chat-item[aria-current]').attributes('data-row')).toContain(second.id)
    expect(two.findAll('.options input')).toHaveLength(2)
    expect(two.get('.ask-actions>button').attributes('disabled')).toBeDefined()
  })
  it('behält nach einer Meinung die Zuständigkeit und gewährt keine Rechte', async () => {
    const { wrapper, pinia, one, first, answer, attention } = await show()
    const file = vi.spyOn(useViewOpenStore(pinia), 'showFile').mockResolvedValue(true)
    await one.get('dd a').trigger('click')
    expect(file).toHaveBeenCalledWith('src/reason.ts', undefined)
    await one.get('.question-menu button').trigger('click')
    const dialog = wrapper.get('.question-action-dialog')
    expect(dialog.get('.question-context strong').text()).toBe('Freigabe')
    expect(dialog.get('.question-context code').text()).toBe('test.ts')
    expect(dialog.get('blockquote bdi').text()).toMatch(/tester/i)
    await dialog.get('.question-context a').trigger('click')
    expect(file).toHaveBeenCalledWith('test.ts', undefined)
    await dialog.get('textarea').setValue('Was meinst du?')
    await dialog.get('form').trigger('submit')
    await flushPromises()
    expect(answer).toHaveBeenCalledWith(
      expect.objectContaining({
        messageId: first.id,
        action: { kind: 'advice', recipient: 'agent:architekt', note: 'Was meinst du?' }
      })
    )
    expect(one.find('.inbox-question').exists()).toBe(true)
    expect(attention.items).toHaveLength(2)
  })
})

it('behält beim Öffnen einer Datei Frage, Auswahl und getrennte Notiz zur Bitte um Rat', async () => {
  const { wrapper, pinia, api, one, first, second } = await show()
  vi.spyOn(useViewOpenStore(pinia), 'showFile').mockResolvedValue(true)
  await one.findAll('.options input')[1]!.setValue()
  await one.get('textarea').setValue('Antwort')
  await one.get('.question-menu button').trigger('click')
  await wrapper.get('dialog textarea').setValue('Rückfrage')
  await wrapper.get('.question-context a').trigger('click')
  wrapper.unmount()
  const back = mountWithApp(InboxView, { pinia, api }).wrapper
  mounted = back
  await flushPromises()
  const card = back.get('[data-inbox-message="' + first.id + '"]')
  expect(card.get('textarea').element.value).toBe('Antwort')
  expect(card.findAll('.options input')[1]!.element).toHaveProperty('checked', true)
  expect(back.get('[data-inbox-message="' + second.id + '"] textarea').element).toHaveProperty('value', '')
  await card.get('.question-menu button').trigger('click')
  expect(back.get('dialog textarea').element).toHaveProperty('value', 'Rückfrage')
  await back.get('dialog form').trigger('submit')
  await flushPromises()
  expect(card.get('textarea').element.value).toBe('Antwort')
  await card.get('.question-menu button').trigger('click')
  expect(back.get('dialog textarea').element).toHaveProperty('value', '')
})

it('springt aus den Gründen und dem Dialog direkt zur Nachricht', async () => {
  const { wrapper, one, two } = await show()
  const focus = vi.spyOn(two.element as HTMLElement, 'focus')
  await one.findAll('dd a')[1]!.trigger('click')
  await flushPromises()
  expect(focus).toHaveBeenCalledTimes(1)
  await one.get('.question-menu button').trigger('click')
  await wrapper.findAll('.question-context a')[1]!.trigger('click')
  await flushPromises()
  expect(wrapper.find('.question-action-dialog').exists()).toBe(false)
  expect(focus).toHaveBeenCalledTimes(2)
})

it('räumt nach einer externen Antwort nur die Entwürfe der erledigten Frage auf', async () => {
  const { first, second, api, pinia } = await show()
  const drafts = useInboxActionDrafts(pinia)
  const firstAnswer = drafts.question(first.id, 'answer')
  firstAnswer.note.value = 'Entwurf'
  const advice = drafts.question(first.id, 'advice')
  advice.note.value = 'Meinung'
  const other = drafts.question(second.id, 'answer')
  other.note.value = 'Noch offen'
  const job = drafts.job(first.id)
  job.note.value = 'Auftrag'
  api.emit('inbox.changed', { ...snapshot([]), revision: 2 })
  await flushPromises()
  expect(firstAnswer.note.value).toBe('Entwurf')
  const answer = message(7, {
    kind: 'response',
    to: [first.from],
    replyTo: first.id,
    correlationId: first.correlationId
  })
  api.emit('inbox.changed', { ...snapshot([first, second, answer]), revision: 3 })
  await flushPromises()
  expect(firstAnswer.note.value).toBe('')
  expect(advice.note.value).toBe('')
  expect(other.note.value).toBe('Noch offen')
  expect(job.note.value).toBe('Auftrag')
})
