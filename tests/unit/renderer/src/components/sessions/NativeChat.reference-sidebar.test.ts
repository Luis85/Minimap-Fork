/** Verweisgrenze nach dem Einfügen des Seitenzitats in der rechten Seitenleiste (native-agent-sessions/127). */
import { flushPromises } from '@vue/test-utils'
import { afterEach, expect, it, vi } from 'vitest'
import RightSidebarReading from '@src/renderer/src/components/frame/RightSidebarReading.vue'
import { usePageContextStore } from '@src/renderer/src/stores/page-context'
import { native } from '@src/shared/contract/native'
import { fakeApi } from '@tests/unit/api-module'
import { session } from '@tests/unit/builders'
import { mountWithApp, unmountLeftovers } from '@tests/unit/mount'
import { initial } from './native-chat-context-world'
import { props } from './native-chat-late-start-world'
import { files, first, refusal, replyQuote, warning, withBase, workContext } from './native-chat-reference-refusal'

afterEach(() => {
  unmountLeftovers()
  vi.useRealTimers()
})

const { sessionId } = props
const pageQuote = { kind: 'quote', text: 'Was ich gerade sehe:\nAlle Sessions' }

async function sidebar(fileCount: 48 | 49) {
  const api = fakeApi()
  const draft = {
    revision: 'r1',
    items: [],
    text: first.text,
    quote: first.quote,
    references: files.slice(0, fileCount)
  }
  api.answer(native.snapshot, () => ({ value: { ...initial, draft } }))
  api.answer(native.capabilities, () => ({
    value: {
      version: '1',
      models: [{ id: first.options.model, efforts: [], defaultEffort: null }],
      features: { stream: 'confirmed', sandbox: 'confirmed', references: 'confirmed', attachments: 'confirmed' },
      profiles: ['read-only']
    }
  }))
  api.answer(native.saveDraft, () => ({ value: true }))
  api.answer(native.start, () => refusal)
  const current = session({ id: sessionId, kind: 'native', status: 'free', location: 'app' })
  const view = mountWithApp(RightSidebarReading, { props: { session: current, sessions: [current] }, api })
  await withBase(view)
  const { wrapper, pinia } = view
  await vi.waitFor(() => expect(wrapper.find('form .page-chip').exists()).toBe(true))
  expect(wrapper.get('form .page-chip').attributes('aria-pressed')).toBe('true')
  expect(usePageContextStore(pinia).context.file).toBeUndefined()
  expect(wrapper.get('form .send').attributes('aria-label')).toBe('Mit Kontext senden')
  expect(wrapper.findAll('form .attached')).toHaveLength(fileCount)
  expect(api.native.start).not.toHaveBeenCalled()

  async function submit(selected: typeof files, attempt: number) {
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    const references = selected.length === 49 ? [...selected, replyQuote] : [...selected, pageQuote, replyQuote]
    expect(api.native.start).toHaveBeenCalledTimes(attempt)
    expect(api.native.start).toHaveBeenLastCalledWith(
      expect.objectContaining({ sessionId, prompt: first.text, references, workContext })
    )
    expect(wrapper.find('.notice[role="alert"]').exists()).toBe(true)
    expect(wrapper.get('.notice[role="alert"]').text()).toContain(warning)
    expect(wrapper.get<HTMLTextAreaElement>('form textarea').element.value).toBe(first.text)
    expect(wrapper.get('form .quote span').text()).toBe(replyQuote.text)
    expect(wrapper.get('.native-work-context .attachment [role="status"]').text()).toBe(
      'Angehängt · Noch nicht gesendet'
    )
  }
  return { wrapper, submit }
}

it('zeigt beim ersten Senden aus der Seitenleiste auch das unmittelbar ergänzte Seitenzitat in der Anzahl', async () => {
  const { submit } = await sidebar(48)
  await submit(files.slice(0, 48), 1)
})

it('meldet erneut 51, wenn nach der Abwahl einer Datei erstmals das Seitenzitat hinzukommt', async () => {
  const { wrapper, submit } = await sidebar(49)
  await submit(files, 1)
  await wrapper.get('form .remove-reference').trigger('click')
  expect(wrapper.findAll('form .attached')).toHaveLength(48)
  expect(wrapper.text()).not.toContain(warning)
  await submit(files.slice(1), 2)
})
