// Ticket 18: Ein offener nativer Chat meldet seinen Sessionkanal für die Kommunikationsleiste an und beim Schließen
// wieder ab; ohne offenen Chat hat die Leiste keinen Kanal.
import { describe, expect, it, vi } from 'vitest'
import { defineComponent, h, ref } from 'vue'
import { useChatIntent } from '@src/renderer/src/composables/use-chat-intent'
import { useChatChannelsStore } from '@src/renderer/src/stores/chat-channels'
import { mountWithApp } from '@tests/unit/mount'
import type { SessionStatus } from '@src/shared/session'
import { sid } from '@tests/fakes/session-id'

const sendText = vi.fn(async () => true)
const Chat = defineComponent({
  setup() {
    useChatIntent(
      sid('s1'),
      {
        observing: ref(false),
        disconnected: ref(false),
        status: ref<SessionStatus | undefined>('free'),
        busy: ref(false),
        rows: [],
        sendText
      },
      () => {}
    )
    return () => h('div')
  }
})

describe('Sessionkanal eines offenen Chats', () => {
  it('steht, solange der Chat steht, und schreibt über dessen Beitrag', async () => {
    const { wrapper } = mountWithApp(Chat)
    const channels = useChatChannelsStore()
    const channel = channels.of('s1')
    expect(channel?.state.value).toBe('free')
    await channel?.sendText('Hallo')
    expect(sendText).toHaveBeenCalledWith('Hallo')
    expect(channels.of('s2')).toBeUndefined()
    wrapper.unmount()
    expect(channels.of('s1')).toBeUndefined()
  })
})
