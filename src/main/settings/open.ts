/** Die Einstellungen der App, wie jeder Einstieg sie öffnet (app-rahmen/120): erst der Umzug, dann alte und neue Ablage als eine. */
import type { AbsolutePath } from '../../shared/brands'
import { strictestWith, type CredentialFiles } from '../../shared/credential-files'
import type { McpServer } from '../../shared/local-agent/mcp-servers'
import type { PathPlatform } from '../../shared/path-containment'
import type { Broadcast } from '../page/publish'
import type { Logger } from '../ports/logger'
import type { WorktreeLinks } from '../ports/project-places'
import type { SettingsSource, SettingsStore } from '../ports/settings-store'
import type { ExtensionSettings } from './extensions'
import { retireAgentAccess } from './retire-agent-access'
import { harnessSettingsIn } from './harness'
import { layeredSettings } from './layered-store'
import { moveSettings, type CoreSettingsLayer } from './moves'
import { ollamaServersIn } from './ollama'
import type { SecretBox } from './secret-move'
import { createServerLists } from './server-lists'
import { createSettings } from './settings'

/** Worauf die Einstellungen eines Profils ruhen; der Zusammenbau wählt es (`app/settings-layer-parts.ts`). */
interface SettingsBase {
  layer: CoreSettingsLayer
  secrets: SecretBox
  worktrees: WorktreeLinks
  paths: PathPlatform
}

export function openSettings({
  store,
  base,
  broadcast,
  log
}: {
  /** `settings.json`: die alte Datei, zugleich der Ort der Schlüssel, die noch nicht umgezogen sind. */
  store: SettingsStore & SettingsSource
  base: SettingsBase
  broadcast: Broadcast
  log: Pick<Logger, 'error' | 'info'>
}) {
  const { layer, secrets, worktrees, paths } = base
  const move = () => moveSettings({ layer, source: store, paths })
  const isLocked = () => {
    const stored = store.stored()
    return 'reason' in stored && stored.reason === 'io'
  }
  // Davor und danach: Auch ein Schritt mitten im Umzug kann auf die Sperre gestoßen sein.
  let isLate = isLocked()
  move()
  isLate ||= isLocked()
  /** War `settings.json` beim Start gesperrt, zieht der Rest um, sobald sie es nicht mehr ist. */
  function isWaiting(): boolean {
    if (!isLate) return false
    if (isLocked()) return true
    isLate = false
    layer.release()
    move()
    return false
  }
  const servers = createServerLists({ layer, source: store, secrets, log, worktrees, paths })
  const settings = createSettings({
    store: layeredSettings(store, layer, servers, worktrees, paths, isWaiting),
    broadcast,
    log
  })
  return {
    ...settings,
    retireAgentAccess: retireAgentAccess(settings, layer, store, paths),
    harness: harnessSettingsIn(layer),
    /**
     * Die Liste „Dateien mit Zugangsdaten“, nach der gesperrt wird (agenten-zugriff/73). Anders als `get`, das dem Fenster
     * den zuletzt bekannten Wert zeigt, gilt bei gerade nicht lesbarer Ablage mindestens die Vorgabe.
     */
    credentialFiles(): CredentialFiles {
      const known = settings.get('credentialFiles')
      return layer.isBusy('app') ? strictestWith(known) : known
    },
    /** Ändert die MCP-Server von Ollama aus dem Formular, nur vom Besitzer. */
    saveServers: servers.save,
    /** Die MCP-Server für einen Lauf in `folder`, mit Klartext: nur für den Kern, der sie gleich startet. */
    ollamaServers: (folder: AbsolutePath): Promise<McpServer[]> => ollamaServersIn(servers, folder, worktrees, paths),
    /** Bringt Klartext in den Schlüsselbund; erst, wenn die Hülle bereit ist. */
    bringSecrets: servers.bringSecrets
  }
}

/** Dasselbe Profil für den Kern und für die Nutzer-Erweiterungen (erweiterungen/52). */
export interface ProfileSettingsBase extends SettingsBase {
  extensions: ExtensionSettings
}

export type OpenedSettings = Omit<ReturnType<typeof openSettings>, 'shutdown'>
