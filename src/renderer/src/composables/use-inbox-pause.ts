import { computed, ref } from 'vue'
import type { DeliveryCommandResult } from '../../../shared/agent-inbox/delivery'
import { useMessages } from './use-i18n'
import { useDialogsStore } from '../stores/dialogs'
import { useInboxDelivery } from '../stores/inbox-delivery'

/**
 * Pausieren, Notstopp und Pause je Agent der Inbox (app-rahmen/88, Plan Entscheidung 12): Kopfzeile und
 * Agentenverzeichnis lösen dieselben Befehle aus. Solange einer läuft, sperrt `busy` die Knöpfe; scheitert er,
 * steht `failed`.
 */
export function useInboxPause() {
  const delivery = useInboxDelivery()
  const dialogs = useDialogsStore()
  const t = useMessages()
  const busy = ref(false)
  const failed = ref(false)
  const paused = computed(() => delivery.snapshot.settings.paused)

  async function run(command: () => Promise<DeliveryCommandResult>): Promise<void> {
    busy.value = true
    failed.value = 'reason' in (await command())
    busy.value = false
  }
  function agentPaused(id: string): boolean {
    return !!delivery.snapshot.pausedAgents?.includes(id)
  }
  function toggle(): Promise<void> {
    return run(() => delivery.configure({ ...delivery.snapshot.settings, paused: !paused.value }))
  }
  function toggleAgent(id: string): Promise<void> {
    return run(() => delivery.manage({ action: 'agent', recipient: id, paused: !agentPaused(id) }))
  }
  /** Der Notstopp wirkt erst nach der Rückfrage. */
  async function stop(): Promise<void> {
    const labels = t.value.inbox.delivery.settings
    const confirmed = await dialogs.confirm({
      title: labels.emergency,
      body: labels.stopDetail,
      action: t.value.inbox.delivery.actions.stop,
      name: 'inbox-stop-all'
    })
    if (confirmed) await run(() => delivery.manage({ action: 'emergency' }))
  }
  return { busy, failed, paused, agentPaused, toggle, toggleAgent, stop }
}
