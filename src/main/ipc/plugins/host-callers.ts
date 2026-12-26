/**
 * Die laufenden Haupt-Teile der Nutzer-Erweiterungen als Aufrufer am Tor (agenten-zugriff/48): je Instanz ihr Schlüssel und
 * was sie rufen darf, nämlich die Grundfläche der API v1 und die `calls` ihres Manifests. Nur eine vertraute Erweiterung
 * steht unter den Teilen des Hosts; wer endet oder abgeschaltet wird, steht hier nicht mehr und erreicht das Tor nicht.
 */
import type { AbsolutePath } from '../../../shared/brands'
import { manifestToPlugin } from '../../../shared/plugins/manifest-to-plugin'
import type { ContributedOperations } from '../../agent-api'
import type { Disposable } from '../../ports/disposable'
import type { ExtensionHost } from './extension-host'
import type { MainPart } from './user-extensions'

interface Options {
  host: Pick<ExtensionHost, 'onParts'>
  operations: Pick<ContributedOperations, 'add'>
  /**
   * Gilt diese Instanz in der Umgebung, ohne Umgebung für das ganze Profil: aus den Nutzerdaten überall, aus einem Ordner
   * nur dort, und nicht abgeschaltet?
   */
  appliesIn(part: MainPart, environment: AbsolutePath | undefined): boolean
}

export function hostCallers({ host, operations, appliesIn }: Options): Disposable {
  let added: Disposable[] = []
  function register(parts: readonly MainPart[]): void {
    const before = added
    // Erst die neuen: Wer bleibt, fehlt so keinen Augenblick, und sein laufender Aufruf bricht nicht ab.
    added = parts.map((part) =>
      operations.add({
        extension: {
          id: part.key,
          calls: manifestToPlugin(part.manifest).calls ?? [],
          appliesIn: (environment) => appliesIn(part, environment)
        },
        handlers: {}
      })
    )
    for (const one of before) one.dispose()
  }
  const listening = host.onParts(register)
  return {
    dispose() {
      listening.dispose()
      register([])
    }
  }
}
