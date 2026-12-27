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
  const question = {
    from: 'agent:tester',
    to: ['human:owner'],
    question: {
      reason: '[Grund](./src/reason.ts)',
      recommendation: 'Bevorzugt **A**',
      waiting: ['Prüfer'],
      options: ['A', 'B']
    }
  }
  const first = message(1, { ...question, body: '**Freigabe** für `test.ts`? [Datei](./test.ts)' })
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
