/**
 * Der Hauptchat des Projekts am Rechner (remote-control/38, 43): das Gespräch, mit dem auch die Handyseite beginnt, und
 * was aus ihm abzweigte.
 */
import { computed, ref } from 'vue'
import { isClaudeInstance } from '../../../shared/accounts/instance'
import { targets } from '../../../shared/provider-settings'
import { sessionRank, type Session } from '../../../shared/session'
import type { NativeReason } from '../../../shared/sessions/native-values'
import { api } from '../app/api'
import { startReasonWord } from '../sessions/native-start-reason'
import { useNativeQuickStartStore } from '../stores/native-quick-start'
import { useNativeStartStore } from '../stores/native-start'
import { NOTICE_TTL, useNoticesStore } from '../stores/notices'
import { useProviderSettingsStore } from '../stores/provider-settings'
import { useSessionsStore } from '../stores/sessions'
import { useMessages } from './use-i18n'
import { useSidebarActions } from './use-sidebar-actions'

export function useMainChat() {
  const sessions = useSessionsStore()
  const providers = useProviderSettingsStore()
  const quick = useNativeQuickStartStore()
  const starts = useNativeStartStore()
  const notices = useNoticesStore()
  const actions = useSidebarActions()
  const t = useMessages()
  const opening = ref(false)
  const main = computed(() => sessions.sessions?.find((session) => session.main))
  /** Was aus ihm abzweigte: Wer dich braucht, zuerst, darin die jüngste Aktivität. */
  const branches = computed(() => {
    const found = sessions.sessions?.filter((session) => session.fromMain && !session.archived) ?? []
    return found.sort(
      (a, b) => sessionRank[a.status ?? 'ended'] - sessionRank[b.status ?? 'ended'] || b.lastActivity - a.lastActivity
    )
  })

  async function reach(): Promise<NativeReason | undefined> {
    const wanted = quick.nativeInstance() ?? targets.claudeChat.instanceId
    const instance = main.value?.providerId ?? (await providers.startInstance(wanted))
    if (!instance) return 'account-off'
    const reply = await starts.openMain(instance)
    if ('reason' in reply) return reply.reason
    const find = async () => (await api.native.overview()).sessions.find(({ id }) => id === reply.value)
    let session = await find()
    // Er geht immer weiter. Misslingt es, sagt der Chat selbst, warum, und bietet „Fortsetzen“ an.
    if (session?.status === 'ended') {
      await starts.resume(reply.value)
      session = await find()
    }
    if (!session) return 'missing'
    await actions.open(session)
    return undefined
  }
  /** Zeigt den Hauptchat; fehlt er, beginnt hier ein leerer, und die erste Nachricht führt ihn. */
  async function open(): Promise<void> {
    if (opening.value) return
    opening.value = true
    const reason = await reach().catch((): NativeReason => 'unavailable')
    opening.value = false
    if (reason) complain(reason)
  }
  function complain(reason: NativeReason): void {
    const claude = isClaudeInstance(main.value?.providerId ?? targets.claudeChat.instanceId)
    const text = startReasonWord(reason, t.value, claude) ?? t.value.nativeChat.error
    notices.show({ kind: 'window', tone: 'error', text, ttl: NOTICE_TTL.window })
  }
  /** Leert den Hauptchat (remote-control/60): Das alte Gespräch bleibt als gewöhnliche Session, ein neues steht da. */
  async function clear(session: Session): Promise<void> {
    if (opening.value) return
    opening.value = true
    const reply = await starts.clearMain(session.id).catch(() => ({ reason: 'unavailable' as const }))
    opening.value = false
    if ('reason' in reply) complain(reply.reason)
    else await open()
  }
  return { main, branches, open, opening, clear, openSession: actions.open }
}
