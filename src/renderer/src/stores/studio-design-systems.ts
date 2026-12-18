import { defineStore } from 'pinia'
import { computed, shallowRef } from 'vue'
import type { SetDefaultResult } from '../../../shared/contract/studio-design-systems'
import { emptyDesignSystems, type DesignSystemsSnapshot } from '../../../shared/studio/design-systems-model'
import { api } from '../app/api'
import { followOnce } from '../composables/use-followers'
import { reportError } from '../errors/report-error'

/**
 * Die Designsysteme des Studios (design-systems/03): der Stand aus dem Ordner
 * des Fensters, wie der Hauptprozess ihn meldet. Ein älterer Stand ersetzt
 * nie einen neueren. „Als Standard setzen“ prüft gegen den gelesenen Stand
 * der Einstellung; die Oberfläche (Ticket 05) zeigt den Grund einer Ablehnung.
 */
export const useStudioDesignSystemsStore = defineStore('studio-design-systems', () => {
  const snapshot = shallowRef<DesignSystemsSnapshot>(emptyDesignSystems())
  const systems = computed(() => snapshot.value.systems)
  const defaultId = computed(() => snapshot.value.default)

  function apply(next: DesignSystemsSnapshot): void {
    if (next.revision > snapshot.value.revision) snapshot.value = next
  }

  function setDefault(id: string): Promise<SetDefaultResult> {
    return api.studioDesignSystems.setDefault({ id, version: snapshot.value.settingsVersion })
  }

  const follow = followOnce(() => {
    snapshot.value = emptyDesignSystems()
    const stop = api.studioDesignSystems.onSnapshot(apply)
    api.studioDesignSystems.show().catch((error: unknown) => reportError('Designsysteme zeigen', error))
    return [stop]
  })

  return { snapshot, systems, defaultId, setDefault, follow }
})
