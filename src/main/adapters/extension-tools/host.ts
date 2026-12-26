/**
 * Adapter „Werkzeuge für Erweiterungen“ (erweiterungen/17, Architektur §10): Pipe und Dateien wie beim Server
 * „studio“ (`../studio-tool/host.ts`, Port `LocalToolHost`), mit dem eigenen Skript des MCP-Prozesses „extensions“
 * und der Vorlage aus `packages/extension-api/template` in seiner Umgebung, dazu Minimaps Datenordner (agenten-zugriff/65). Die Dateien für `--mcp-config` und die
 * der Grants liegen unter den Nutzerdaten, nie im Repository. Der Prozess ist das Programm der App mit dem
 * Startschalter `--minimap-mcp-server=extensions` (Spec-Review P1-9), auch im ausgelieferten Paket.
 */
import { EXTENSION_TEMPLATE_VARIABLE } from '../../../shared/extension-tools/tools'
import { FOLDER_SERVER_DATA, FOLDER_SERVER_SANDBOXES } from '../../../shared/mcp/folder-server'
import type { LocalToolHost } from '../../ports/studio-tool'
import type { AppPlaces } from '../folder-tools/server-run'
import { pipeToolHost, type HostOptions } from '../studio-tool/host'

interface ExtensionHostOptions extends HostOptions {
  template: string
  /** Datenordner und Sandbox-Ordner der App; ohne gibt der Server kein Werkzeug mit Dateien frei. */
  appPlaces?: AppPlaces
}

export function extensionToolsHost(options: ExtensionHostOptions): LocalToolHost {
  return pipeToolHost(options, {
    kind: 'extensions',
    prefix: 'minimap-extensions',
    env: {
      [EXTENSION_TEMPLATE_VARIABLE]: options.template,
      ...(options.appPlaces && {
        [FOLDER_SERVER_DATA]: options.appPlaces.folder,
        [FOLDER_SERVER_SANDBOXES]: options.appPlaces.sandboxes
      })
    }
  })
}
