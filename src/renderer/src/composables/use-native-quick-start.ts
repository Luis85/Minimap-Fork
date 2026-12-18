/**
 * Der native Schnellstart (M15, Ticket 58; D47, D10, D31, D51): Bei nativem Standard öffnet „Neue
 * Session“ ohne Zwischendialog einen Chat im rechten Seitenbereich. Der Hauptbereich bleibt, wie er
 * ist, etwa die Detailseite eines Arbeitsstands. Geöffnet wird nur die Session, kein Auftrag: Fokus,
 * Anhang und „Teile deine Gedanken“ senden nichts. Ein leerer Chat für denselben Ort wird
 * wiederverwendet, statt einen zweiten zu öffnen. Ordner ist die Vorschau des Hauptbereichs, sonst
 * die aktuelle Arbeitskopie; gewechselt wird keine von beiden. Terminal-Standard und erweiterte
 * Optionen bleiben beim bisherigen Weg.
 */
import { api } from '../app/api'
import { pathPlatformFor, sameFolder } from '../../../shared/path-containment'
import { targets } from '../../../shared/provider-settings'
import type { Session } from '../../../shared/session'
import { suggestContext, type Suggestion } from '../../../shared/work-contexts/session-links'
import { useCheckoutSelectionStore } from '../stores/checkout-selection'
import { useEnvironmentStore } from '../stores/environment'
import { useProviderSettingsStore } from '../stores/provider-settings'
import { useRightSidebarStore } from '../stores/right-sidebar'
import { useSettingsStore } from '../stores/settings'
import { useSessionsStore } from '../stores/sessions'
import { useViewStore } from '../stores/view'
import { useWorkContextAssignmentsStore } from '../stores/work-context-assignments'
import { useWorkContextSessionsStore } from '../stores/work-context-sessions'
import { useWorkContextsStore } from '../stores/work-contexts'

/** Wo und wofür: ein Ordner (sonst Vorschau oder aktuelle Arbeitskopie) und ein ausdrücklich gewählter Stand. */
interface QuickStart {
  folder?: string | undefined
  contextId?: string | undefined
}

/** Ein leerer, freier Chat ohne Auftrag und Entwurf. */
const untouched = (session: Session) =>
  session.kind === 'native' &&
  session.status === 'free' &&
  !session.lastMessage &&
  !session.hasNativeDraft &&
  !session.archived

export function useNativeQuickStart() {
  const providers = useProviderSettingsStore()
  const settings = useSettingsStore()
  const environment = useEnvironmentStore()
  const selection = useCheckoutSelectionStore()
  const sessions = useSessionsStore()
  const sidebar = useRightSidebarStore()
  const contexts = useWorkContextSessionsStore()
  const assignments = useWorkContextAssignmentsStore()
  const list = useWorkContextsStore()
  const view = useViewStore()
  const platform = pathPlatformFor(api.host.id)

  /** Die native Anbieterinstanz des Standards; ohne nativen Standard keine. */
  function nativeInstance(): string | undefined {
    const preferred = providers.preferred
    if (preferred?.kind === 'native' && !providers.current?.disabled.includes(preferred.instanceId))
      return preferred.instanceId
    return settings.values.preferredSessionKind === 'native' ? targets.chat.instanceId : undefined
  }

  /** Ticket vor Feature vor Arbeitskopie vor letzter Verwendung; ein Gleichstand wird zur Wahl. */
  function suggestion(path: string, contextId: string | undefined): Suggestion {
    if (contextId) return { kind: 'single', id: contextId, reason: 'checkout' }
    const here = new Set(assignments.at(path).map((row) => row.contextId))
    const used = new Map<string, number>()
    for (const use of contexts.uses) used.set(use.contextId, Math.max(used.get(use.contextId) ?? 0, use.at))
    const active = list.contexts.filter((item) => (item.state ?? 'active') === 'active')
    return suggestContext(
      active.map((item) => ({ id: item.id, checkout: here.has(item.id), lastUsed: used.get(item.id) }))
    )
  }

  /** Ein schon geöffneter, leerer Chat am selben Ort mit demselben Ziel. */
  function reusable(path: string, instance: string, wanted: Suggestion): Session | undefined {
    const target = wanted.kind === 'single' ? wanted.id : undefined
    return (sessions.sessions ?? []).find((session) => {
      if (!untouched(session) || session.providerId !== instance || !sameFolder(session.cwd, path, platform))
        return false
      const shown = contexts.composer(session.id)
      if (shown.kind === 'choice') return wanted.kind === 'tie'
      return (shown.kind === 'link' ? shown.link.contextId : undefined) === target
    })
  }

  async function opened(instance: string, path: string): Promise<Session | undefined> {
    const folders = await api.native.folders()
    const folder = 'value' in folders ? folders.value.find((item) => sameFolder(item.path, path, platform)) : undefined
    if (!folder) return undefined
    const reply = await api.native.open({ providerId: instance, folder: folder.key })
    if ('reason' in reply) return undefined
    const id = reply.value.snapshot.sessionId
    const overview = await api.native.overview()
    return overview.sessions.find((session) => session.id === id)
  }

  /** `true`, wenn der native Schnellstart übernommen hat; sonst geht der Aufrufer den bisherigen Weg. */
  async function start({ folder, contextId }: QuickStart = {}): Promise<boolean> {
    const instance = nativeInstance()
    const path = folder ?? selection.preview ?? selection.current ?? environment.environment?.path
    if (!instance || !path) return false
    // Auf der Detailseite eines Stands ist er gewählt (Clickdummy Weg 03).
    const shown = view.view
    const wanted = suggestion(path, contextId ?? (shown.kind === 'workContext' ? shown.id : undefined))
    const known = reusable(path, instance, wanted)
    const session = known ?? (await opened(instance, path))
    if (!session) return false
    if (!known) await contexts.begin(session.id, wanted)
    await sidebar.showSession(session)
    return true
  }

  return { nativeInstance, start }
}
