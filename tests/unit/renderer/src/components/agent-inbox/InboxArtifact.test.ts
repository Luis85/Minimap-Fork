import { describe, it, expect, vi } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { mountWithApp } from '@tests/unit/mount'
import { message, snapshot } from '@tests/fakes/inbox-snapshot'
import { useInboxStore } from '@src/renderer/src/stores/inbox'
import InboxComposer from '@src/renderer/src/components/agent-inbox/InboxComposer.vue'
import InboxReferences from '@src/renderer/src/components/agent-inbox/InboxReferences.vue'

const example = snapshot([message(1, { from: 'agent:tester', to: ['human:owner'], kind: 'status' })])
const thread = example.threads[0]!
const path = '.minimap/chats/' + thread.id + '/artifacts/example.txt'
describe('Artefakte im Nachrichteneditor', () => {
  it('kopiert erst nach Bestätigung und sendet den relativen Verweis im Entwurf', async () => {
    const reference = { kind: 'artifact', path }
    const copy = vi.fn().mockResolvedValue({ value: reference })
    const sendMessage = vi.fn().mockResolvedValue({ ok: true, id: message(2).id })
    const { wrapper, pinia } = mountWithApp(InboxComposer, {
      props: { thread },
      api: {
        inboxArtifacts: { copy },
        inbox: {
          chatDraft: vi.fn().mockResolvedValue(null),
          saveChatDraft: vi.fn().mockResolvedValue({ ok: true }),
          sendMessage
        }
      }
    })
    useInboxStore(pinia).snapshot = example
    await flushPromises()
    await wrapper.get('textarea').setValue('Prüfen')
    await wrapper.get('button[aria-expanded]').trigger('click')
    await wrapper.get('[data-artifact]').trigger('click')
    await wrapper.get('[data-artifact-path]').setValue('docs/plan.md')
    expect(copy).not.toHaveBeenCalled()
    await wrapper.get('[data-artifact-copy]').trigger('click')
    await flushPromises()
    expect(copy).toHaveBeenCalledWith({ threadId: thread.id, source: 'docs/plan.md' })
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(sendMessage).toHaveBeenCalledWith(expect.objectContaining({ references: [reference] }))
    wrapper.unmount()
  })
  it('zeigt HTML als Text ohne aktives Dokument oder Systemstart', async () => {
    const text = '<script>danger()</script>'
    const preview = vi.fn().mockResolvedValue({ value: { text, size: text.length } })
    const { wrapper } = mountWithApp(InboxReferences, {
      props: { entries: [{ kind: 'artifact', path }] },
      api: { inboxArtifacts: { preview } }
    })
    await wrapper.get('button.reference').trigger('click')
    await flushPromises()
    expect(wrapper.get('pre').text()).toBe(text)
    expect(wrapper.get('pre').attributes('tabindex')).toBe('0')
    expect(wrapper.get('pre').attributes('aria-labelledby')).toBe(wrapper.get('h1').attributes('id'))
    expect(wrapper.get('button.reference').attributes('aria-haspopup')).toBe('dialog')
    expect(wrapper.find('script,iframe').exists()).toBe(false)
    wrapper.unmount()
  })
})
