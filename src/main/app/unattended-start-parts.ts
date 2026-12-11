/**
 * Baut den Start ohne Klick (always-on-agents/03) aus den Teilen des
 * Zusammenbaus. Eigene Datei, damit `compose.ts` nicht wächst. Der Wächter
 * (always-on-agents/04) bekommt das Objekt; bis dahin nutzt es nur der
 * E2E-Einstieg (`AppParts.exposeUnattendedStart`).
 */
import { createUnattendedStart, type UnattendedStartDependencies } from '../autopilot'
import type { AppFiles } from '../host'
import { processLanguage } from '../../shared/i18n/current'
import type { AppData } from '../ports/app-data'
import type { ClaudeData } from '../ports/claude-data'
import type { HostPlatform } from '../ports/host-platform'
import type { WindowRegistry } from '../ports/window-registry'
import { localTemplates, readTemplateLists, workflowState } from '../workflow'

/** Was der Start ohne Klick vom Zusammenbau bekommt: die Teile des Starts aus dem Dialog und mehr. */
interface UnattendedStartParts extends Omit<
  UnattendedStartDependencies,
  'workflowConfigOf' | 'templatesOf' | 'language' | 'ownerOf' | 'autoModeHidden' | 'platform' | 'data'
> {
  platform: UnattendedStartDependencies['platform'] & Pick<HostPlatform, 'shellVariables'>
  data: UnattendedStartDependencies['data'] & Pick<ClaudeData, 'autoModeHidden' | 'settingsVariables'>
  appData: AppData
  appFiles: Pick<AppFiles, 'file'>
  registry: Pick<WindowRegistry, 'environmentPages'>
}

export function unattendedStartOf({ appData, appFiles, registry, ...parts }: UnattendedStartParts) {
  const { files, platform, data } = parts
  return createUnattendedStart({
    ...parts,
    workflowConfigOf: async (environmentPath) => (await workflowState({ appData, files }, environmentPath)).config,
    templatesOf: (environmentPath) => readTemplateLists(files, environmentPath, localTemplates({ appFiles })),
    language: processLanguage,
    ownerOf: (environmentPath) =>
      registry.environmentPages().find(({ environment }) => environment.path === environmentPath)?.page,
    // Mit den Variablen der Login-Shell, wie „Standard (Wert)“ im Dialog: `CLAUDE_CONFIG_DIR` kann dort stehen.
    autoModeHidden: async (startFolder) =>
      data.autoModeHidden(startFolder, await platform.shellVariables(data.settingsVariables))
  })
}
