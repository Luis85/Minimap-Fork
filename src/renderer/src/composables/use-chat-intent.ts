import { computed, nextTick, provide, type Ref } from 'vue'
import type { SessionId } from '../../../shared/brands'
import type { SessionStatus } from '../../../shared/session'
import type { NativeRow } from '../sessions/native-timeline'
import { chatState } from '../sessions/composer-intent'
import { useComposerIntentStore } from '../stores/composer-intent'
import { usePluginSlotsStore } from '../stores/plugin-slots'
import { chatBridgeKey } from './use-chat-bridge'

/**
 * Die Brücke des nativen Chats zu den Teilen aus Erweiterungen (native-agent-sessions/47): Stand der Session, Absicht
 * im Composer und Gesprächsbeitrag ohne den Entwurf. Dazu die IDs der Interaktionsblöcke im Verlauf, damit jede
 * Interaktion einmal erscheint, und das Verlassen einer Absicht mit dem Fokus zurück im Nachrichtenfeld.
 */
export function useChatIntent(
  sessionId: SessionId,
  parts: {
    observing: Ref<boolean>
    disconnected: Ref<boolean>
    status: Ref<SessionStatus | undefined>
    busy: Ref<boolean>
    rows: readonly NativeRow[]
    sendText: (text: string) => Promise<boolean>
  },
  focusField: () => void
) {
  const intents = useComposerIntentStore()
  const slots = usePluginSlotsStore()
  const state = computed(() =>
    chatState({
      observing: parts.observing.value,
      disconnected: parts.disconnected.value,
      status: parts.status.value,
      busy: parts.busy.value
    })
  )
  provide(chatBridgeKey, {
    sessionId,
    state,
    begin: (intent) => intents.begin(sessionId, intent),
    sendText: parts.sendText
  })
  const intentOpen = computed(() => !!intents.open[sessionId])
  const anchored = computed(() =>
    parts.rows.flatMap((row) =>
      row.kind === 'block' && row.block.type === 'interaction' ? [row.block.interactionId] : []
    )
  )
  async function leaveIntent(): Promise<void> {
    intents.end(sessionId)
    await nextTick()
    focusField()
  }
  return { chatParts: computed(() => slots.nativeChat), intentOpen, anchored, leaveIntent }
}
