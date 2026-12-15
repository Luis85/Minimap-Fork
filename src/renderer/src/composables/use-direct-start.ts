import { ref } from 'vue'
import type { ProviderTarget } from '../../../shared/sessions/provider-offer'
import { useProviderSettingsStore } from '../stores/provider-settings'
import { useShellsStore } from '../stores/shells'

/** Dialog und Schnellstart merken das Ziel erst nach einem erfolgreichen Terminalstart. */
export function useDirectStart() {
  const shells = useShellsStore()
  const preferences = useProviderSettingsStore()
  return async (target: ProviderTarget, input: { prompt: string; name?: string; folder?: string }) => {
    const started = await shells.startAgent({ instanceId: target.instanceId, ...input })
    if (started) void preferences.remember(target)
    return started
  }
}

/** Der Dialog sperrt weitere Starts bis zur Antwort und bleibt bei einem Fehler offen. */
export function useDialogDirectStart(close: () => void) {
  const launch = useDirectStart()
  const directPending = ref(false)
  const directFailed = ref(false)
  async function startDirect(
    target: ProviderTarget,
    { name, prompt, folder }: { name: string; prompt: string; folder: string }
  ) {
    directPending.value = true
    directFailed.value = false
    try {
      const started = await launch(target, { name, prompt, ...(folder && { folder }) })
      if (started) close()
      else directFailed.value = true
    } catch {
      directFailed.value = true
    } finally {
      directPending.value = false
    }
  }
  return { directPending, directFailed, startDirect }
}
