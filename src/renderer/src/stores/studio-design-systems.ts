import { defineStore } from 'pinia'
import { computed, ref, shallowRef } from 'vue'
import type { SetDefaultResult } from '../../../shared/contract/studio-design-systems'
import { emptyDesignSystems, type DesignSystemsSnapshot } from '../../../shared/studio/design-systems-model'
import { api } from '../app/api'
import { m } from '../composables/use-i18n'
import { followOnce } from '../composables/use-followers'
import { reportError } from '../errors/report-error'
import { useEnvironmentStore } from './environment'
import { NOTICE_TTL, useNoticesStore } from './notices'
import { useSettingsStore } from './settings'

/** Wie ein neues Designsystem entsteht, aus dem Plus des Abschnitts (D4, D13). */
export type DesignSystemAddKind = 'describe' | 'derive' | 'import'

/**
 * Ein Dialog, um den der Abschnitt „Designsysteme“ gebeten hat (design-systems/05).
 * Anlegen, Einrichten und Duplizieren zeigt Ticket 12, Löschen Ticket 06.
 */
export type DesignSystemDialogRequest =
  | { kind: 'add'; from: DesignSystemAddKind }
  | { kind: 'setup'; path: string }
  | { kind: 'duplicate'; id: string }
  | { kind: 'delete'; id: string }

/**
 * Die Designsysteme des Studios (design-systems/03): der Stand aus dem Ordner
 * des Fensters, wie der Hauptprozess ihn meldet. Ein älterer Stand ersetzt
 * nie einen neueren. „Als Standard setzen“ prüft gegen den gelesenen Stand
 * der Einstellung; eine Ablehnung zeigt eine Meldung mit dem Grund.
 * Dazu, ob der Abschnitt je Ordner eingeklappt ist (D31), und der Dialog, um
 * den er gebeten hat.
 */
export const useStudioDesignSystemsStore = defineStore('studio-design-systems', () => {
  const snapshot = shallowRef<DesignSystemsSnapshot>(emptyDesignSystems())
  const systems = computed(() => snapshot.value.systems)
  const defaultId = computed(() => snapshot.value.default)
  const settings = useSettingsStore()
  const environment = useEnvironmentStore()
  /** Ohne Umgebung gilt die Wahl nur, solange das Fenster offen ist. */
  const collapsedHere = ref(false)
  const collapsed = computed<boolean>({
    get: () => {
      const folder = environment.environment?.path
      return folder ? settings.values.studioDesignSystemsCollapsed[folder] === true : collapsedHere.value
    },
    set: (value) => {
      const folder = environment.environment?.path
      if (folder) settings.setEntry('studioDesignSystemsCollapsed', folder, value)
      else collapsedHere.value = value
    }
  })
  const dialog = ref<DesignSystemDialogRequest>()

  function apply(next: DesignSystemsSnapshot): void {
    if (next.revision > snapshot.value.revision) snapshot.value = next
  }

  function setDefault(id: string): Promise<SetDefaultResult> {
    return api.studioDesignSystems.setDefault({ id, version: snapshot.value.settingsVersion })
  }

  /** „Standard für neue Prototypen“ aus dem Menü: setzt und meldet eine Ablehnung mit ihrem Grund. */
  async function makeDefault(id: string): Promise<boolean> {
    const result = await setDefault(id).catch((error: unknown) => {
      reportError('Designsystem als Standard setzen', error)
      return undefined
    })
    if (!result || 'ok' in result) return !!result
    const words = m().studio
    const reasons: Partial<Record<string, string>> = words.reasons
    useNoticesStore().show({
      kind: 'window',
      tone: 'error',
      text: words.designSystems.failed,
      detail: reasons[result.reason] ?? words.reasons.other,
      ttl: NOTICE_TTL.window
    })
    return false
  }

  const requestAdd = (from: DesignSystemAddKind): void => void (dialog.value = { kind: 'add', from })
  const requestSetup = (path: string): void => void (dialog.value = { kind: 'setup', path })
  const requestDuplicate = (id: string): void => void (dialog.value = { kind: 'duplicate', id })
  const requestDelete = (id: string): void => void (dialog.value = { kind: 'delete', id })
  const closeDialog = (): void => void (dialog.value = undefined)

  const follow = followOnce(() => {
    snapshot.value = emptyDesignSystems()
    const stop = api.studioDesignSystems.onSnapshot(apply)
    api.studioDesignSystems.show().catch((error: unknown) => reportError('Designsysteme zeigen', error))
    return [stop, closeDialog]
  })

  return {
    snapshot,
    systems,
    defaultId,
    collapsed,
    dialog,
    setDefault,
    makeDefault,
    requestAdd,
    requestSetup,
    requestDuplicate,
    requestDelete,
    closeDialog,
    follow
  }
})
