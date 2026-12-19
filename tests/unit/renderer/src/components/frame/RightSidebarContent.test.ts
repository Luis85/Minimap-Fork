import { flushPromises } from '@vue/test-utils'
import { defineComponent, h } from 'vue'
import { describe, expect, it, vi } from 'vitest'
import { mountWithApp } from '@tests/unit/mount'
import { session } from '@tests/unit/builders'
import { useRightSidebarStore } from '@src/renderer/src/stores/right-sidebar'
import { useTerminalsStore } from '@src/renderer/src/stores/terminals'
import RightSidebarContent from '@src/renderer/src/components/frame/RightSidebarContent.vue'

vi.mock('@src/renderer/src/components/sessions/NativeChat.vue', () => ({
  __esModule: true,
  default: defineComponent({
    name: 'NativeChat',
    props: { sessionId: String, title: String, cwd: String, pane: String },
    setup: (props) => () => h('div', { class: 'native-chat-stub', 'data-title': props.title }, props.sessionId)
  })
}))

const native = session({ id: 'chat', kind: 'native', title: 'Plan', status: 'free', location: 'app' })
/** Läuft außerhalb der App, öffnet sich darum zum Lesen. */
const terminal = session({ id: 'review', status: 'free', location: 'terminal' })

async function show(item: typeof native) {
  const mounted = mountWithApp(RightSidebarContent, {
    props: { sessions: [native, terminal] },
    stubs: { ReadingView: true }
  })
  await useRightSidebarStore().showSession(item)
  await flushPromises()
  return mounted.wrapper
}

describe('RightSidebarContent', () => {
  it('zeigt eine native Session als Chat statt der Lesesicht, die kein Protokoll laden kann', async () => {
    const wrapper = await show(native)
    expect(wrapper.find('reading-view-stub').exists()).toBe(false)
    const chat = wrapper.get('.native-chat-stub')
    expect(chat.text()).toBe('chat')
    expect(chat.attributes('data-title')).toBe('Plan')
  })

  it('zeigt eine Terminal-Session außerhalb der App weiter in der Lesesicht', async () => {
    const wrapper = await show(terminal)
    expect(wrapper.find('.native-chat-stub').exists()).toBe(false)
    expect(wrapper.find('reading-view-stub').exists()).toBe(true)
  })

  it('zeigt beim Start einer Session die Schritte über dem Terminal, bis sein Bild steht, statt einer leeren Fläche', async () => {
    const started = session({ id: 'neu', status: 'running', location: 'app' })
    // Die Stores erst nach dem Einhängen: `mountWithApp` bringt sein eigenes Pinia.
    const mounted = mountWithApp(RightSidebarContent, { props: { sessions: [started] }, stubs: { transition: true } })
    const terminals = useTerminalsStore()
    terminals.openIds = [started.id]
    terminals.builds.set(started.id, {
      steps: [{ key: 'connecting', state: 'running' }],
      startedAt: 0,
      fresh: true,
      waking: false,
      typed: ''
    })
    await useRightSidebarStore().showSession(started)
    await flushPromises()
    const frame = mounted.wrapper.get('.sidebar-terminal-frame')
    expect(frame.find('.sidebar-terminal').exists()).toBe(true)
    expect(frame.find('.start-steps').exists()).toBe(true)

    terminals.builds.set(started.id, {
      steps: [{ key: 'connecting', state: 'done' }],
      startedAt: 0,
      fresh: true,
      waking: false,
      typed: ''
    })
    await flushPromises()
    expect(mounted.wrapper.find('.start-steps').exists()).toBe(false)
    mounted.wrapper.unmount()
  })
})
