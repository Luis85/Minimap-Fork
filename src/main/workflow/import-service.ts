/**
 * Der Dienst „Anforderungen importieren“ einer Umgebung (Port `ports/requirements-import.ts`, workflow-board/76): hält die
 * Quellen (`import-sources.ts`), lässt je Umgebung einen Import zugleich schreiben und meldet dessen Fortschritt jedem,
 * der zuhört. Die Schritte selbst stehen in `import-steps.ts`.
 *
 * Endet die Umgebung, während ein Import läuft, ist seine Quelle sofort frei: Steht sein Plan noch nicht, antwortet er
 * `failed` und hat nichts geschrieben; sonst schreibt er zu Ende.
 */
import type { AbsolutePath } from '../../shared/brands'
import { isOwner } from '../../shared/agent-api/caller'
import { processLanguage } from '../../shared/i18n/current'
import { samePath, type PathPlatform } from '../../shared/path-containment'
import type { SharedService } from '../ports/environment-services'
import type { ImportProgress, RequirementsImport } from '../ports/requirements-import'
import { createHeldSources } from './import-sources'
import { openImportSource, previewImport, recountImportSource, runImport, type ImportStepParts } from './import-steps'

export interface RequirementsImportParts extends ImportStepParts {
  pathPlatform: PathPlatform
}

const ownerOnly = async () => ({ reason: 'owner-only' }) as const

/** Ergibt den Dienst je Umgebung. */
export function createRequirementsImports(
  parts: RequirementsImportParts
): (environment: AbsolutePath) => SharedService<RequirementsImport> {
  const { pathPlatform, log } = parts
  /**
   * Umgebungen, in die gerade ein Import schreibt. Das überdauert den einzelnen Dienst: Schließt eine Umgebung und öffnet
   * gleich wieder, schriebe sonst ein zweiter Import neben dem ersten.
   */
  const writing = new Set<AbsolutePath>()

  return (environment) => {
    const sources = createHeldSources((source) => openImportSource(parts, environment, source, pathPlatform))
    const listeners = new Set<(progress: ImportProgress) => void>()
    function report(progress: ImportProgress): void {
      for (const listener of listeners) {
        try {
          listener(progress)
        } catch (error) {
          log.error('Fortschritt eines Imports melden', error)
        }
      }
    }

    const imports: RequirementsImport = {
      open: (ref) => sources.open(ref),
      async survey(ref, fields) {
        const opened = await sources.take(ref)
        return 'reason' in opened ? opened : recountImportSource(opened.planned, fields)
      },
      async preview(ref, mapping) {
        const opened = await sources.take(ref)
        if ('reason' in opened) return opened
        return previewImport(parts, environment, opened.planned, mapping, processLanguage())
      },
      async run(ref, mapping) {
        if ([...writing].some((other) => samePath(other, environment, pathPlatform))) return { reason: 'busy' }
        writing.add(environment)
        try {
          return await sources.importing(ref, ({ source, planned }) =>
            runImport(parts, { environment, source, planned }, mapping, {
              platform: pathPlatform,
              language: processLanguage(),
              progress: (done, total) => report({ holder: ref.holder, done, total })
            })
          )
        } finally {
          writing.delete(environment)
        }
      },
      release: (holder) => sources.release(holder),
      watch(listener) {
        // Jede Anmeldung für sich: Dieselbe Funktion darf zweimal zuhören.
        const own = (progress: ImportProgress) => listener(progress)
        listeners.add(own)
        return { dispose: () => void listeners.delete(own) }
      }
    }
    const closed: RequirementsImport = {
      open: ownerOnly,
      survey: ownerOnly,
      preview: ownerOnly,
      run: ownerOnly,
      release: () => undefined,
      watch: imports.watch
    }
    return { for: (caller) => (isOwner(caller) ? imports : closed), dispose: () => sources.dispose() }
  }
}
