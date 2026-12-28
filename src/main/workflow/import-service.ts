/**
 * Der Dienst „Anforderungen importieren“ einer Umgebung (Port `ports/requirements-import.ts`, workflow-board/76): hält die
 * Quellen (`import-sources.ts`), lässt je Umgebung einen Import zugleich schreiben und meldet dessen Fortschritt jedem,
 * der zuhört. Die Schritte selbst stehen in `import-steps.ts`.
 *
 * Endet die Umgebung, während ein Import läuft, ist seine Quelle sofort frei: Steht sein Plan noch nicht, antwortet er
 * `failed` und hat nichts geschrieben; sonst schreibt er zu Ende.
 *
 * Wer nicht der Besitzer ist, importiert nur aus der Umgebung und ihren Worktrees (workflow-board/84). Gelesen wird dann
 * der aufgelöste Ordner, den der Dienst geprüft hat, bei jedem Aufruf neu, und ohne das, was in Minimaps Datenordner oder im
 * Git-Ordner liegt (E330).
 * Gehalten wird für ihn nichts: Er hat keinen Dialog, der die Quelle beim Schließen freigibt, und rechnete sonst noch mit
 * altem Text, lange nachdem sich die Dateien geändert haben.
 */
import type { AbsolutePath } from '../../shared/brands'
import { isOwner } from '../../shared/agent-api/caller'
import type { Refused } from '../../shared/file-problem'
import { outsideGitFolder } from '../../shared/git/explore'
import { processLanguage } from '../../shared/i18n/current'
import { containsPath, samePath, type PathPlatform } from '../../shared/path-containment'
import { createStateSource } from '../page/state-source'
import { agentView } from '../ports/data-folder'
import type { ServiceViewer, SharedService } from '../ports/environment-services'
import type { MarkdownSource } from '../ports/markdown-source'
import type { ImportProgress, RequirementsImport } from '../ports/requirements-import'
import type { Board } from './board'
import { createHeldSources } from './import-sources'
import { openImportSource, previewImport, recountImportSource, runImport, type ImportStepParts } from './import-steps'

interface RequirementsImportParts extends ImportStepParts {
  board: ImportStepParts['board'] & { watch: Pick<Board['watch'], 'refresh'> }
  pathPlatform: PathPlatform
  /** Die Ordner, die als Worktrees der Umgebung gelten, sobald sie gelesen sind. */
  worktreesOf(environment: AbsolutePath): Promise<readonly string[]>
}

type Outside = Refused<'outside-scope'>
const outside: Outside = { reason: 'outside-scope' }

/** Eine Quelle, die der Aufrufer öffnen darf, und was er darin nicht sieht. */
interface Placed {
  source: string
  closed?: ((entry: string) => boolean) | undefined
  /** Enthält die gelesene Datei Zugangsdaten? Erst danach gefragt: Ein gesperrter Ordner kann Ausnahmen haben. */
  isSecret?: ((entry: string) => Promise<boolean>) | undefined
}

/** Nach so vielen Dateien auf einmal sieht der Dienst auf der Festplatte nach. */
const PARALLEL = 16

/** Die Quelle ohne den Inhalt der Dateien, die `isSecret` nennt. */
function withoutSecrets(source: MarkdownSource, isSecret: Placed['isSecret']): MarkdownSource {
  if (!isSecret) return source
  return {
    ...source,
    async readMarkdown(...args) {
      const read = await source.readMarkdown(...args)
      if ('reason' in read) return read
      const files = []
      for (let start = 0; start < read.files.length; start += PARALLEL) {
        const batch = read.files.slice(start, start + PARALLEL)
        const secret = await Promise.all(batch.map(({ path }) => isSecret(path)))
        files.push(...batch.filter((_file, at) => !secret[at]))
      }
      return { ...read, files }
    }
  }
}

/** Ergibt den Dienst je Umgebung. */
export function createRequirementsImports(
  parts: RequirementsImportParts
): (environment: AbsolutePath) => SharedService<RequirementsImport> {
  const { pathPlatform, log, markdownSource } = parts
  /**
   * Umgebungen, in die gerade ein Import schreibt. Das überdauert den einzelnen Dienst: Schließt eine Umgebung und öffnet
   * gleich wieder, schriebe sonst ein zweiter Import neben dem ersten.
   */
  const writing = new Set<AbsolutePath>()

  /** Liegt der Ordner, aufgelöst, in der Umgebung oder einem ihrer Worktrees und weder im Git- noch in Minimaps Datenordner? */
  async function inside(environment: AbsolutePath, viewer: ServiceViewer, source: string): Promise<Placed | Outside> {
    const { dataFolder } = parts.files
    const real = await markdownSource.realFolder(source)
    if (real === undefined || (await dataFolder?.closed(real, viewer))) return outside
    const roots = [environment, ...(await parts.worktreesOf(environment))]
    const realRoots = await Promise.all(roots.map((root) => markdownSource.realFolder(root)))
    const isOpen = realRoots.some(
      (root) =>
        root !== undefined && containsPath(root, real, pathPlatform) && outsideGitFolder(real.slice(root.length))
    )
    if (!isOpen) return outside
    const hidden = await dataFolder?.closedUnder(real, viewer)
    return {
      source: real,
      closed: (entry) => !outsideGitFolder(entry) || hidden?.(entry) === true,
      // Auch eine Datei der Liste „Dateien mit Zugangsdaten“ liest nur der Besitzer ein (agenten-zugriff/73).
      // Es zählt auch der Pfad, wie der Aufrufer ihn nennt: Ein Verweis `secrets` führt sonst an der Liste vorbei.
      isSecret:
        dataFolder &&
        (async (entry) =>
          (await dataFolder.credentials(`${source}/${entry}`, viewer, { projects: roots })) ||
          dataFolder.credentials(`${real}/${entry}`, viewer, { projects: roots }))
    }
  }

  return (environment) => {
    type Opened = Exclude<Awaited<ReturnType<typeof openImportSource>>, Refused<string>>
    type Reason = Extract<Awaited<ReturnType<typeof openImportSource>>, Refused<string>>['reason']
    const sources = createHeldSources<Opened, Reason>()
    const progress = createStateSource<[ImportProgress]>()

    function importsOf(viewer: ServiceViewer): RequirementsImport {
      /** Zwei Fenster sind zwei Halter; für jeden anderen Aufrufer hält der Dienst nichts. */
      const holder = 'window' in viewer ? (viewer.window ?? '') : ''
      // Welche Vorlagen gelten, fragt Minimap für sich: Mit neuen Epics entsteht sonst je Aufrufer eine andere Konfiguration.
      const seen = { ...parts, files: agentView(parts.files, viewer), templateFiles: parts.files }
      type Ref = Parameters<typeof sources.take>[0]
      type Use<Answer> = (opened: Opened) => Promise<Answer>
      /** Ruft `run` mit der Quelle dieses Aufrufers; dem Besitzer steht jeder Pfad offen, ohne einmal zu warten. */
      function from<Answer>(source: string, run: (ref: Ref) => Promise<Answer>): Promise<Answer | Outside> {
        const read = (at: Placed) => ({
          ...{ holder, source: at.source },
          read: () => {
            const reading = { ...seen, markdownSource: withoutSecrets(markdownSource, at.isSecret) }
            return openImportSource(reading, environment, at.source, pathPlatform, at.closed)
          }
        })
        if (isOwner(viewer)) return run(read({ source }))
        return inside(environment, viewer, source).then<Answer | Outside>((at) => ('reason' in at ? at : run(read(at))))
      }
      /** Rechnet mit der Quelle: beim Besitzer mit der gehaltenen, sonst mit einer nur für diesen Aufruf gelesenen. */
      async function using<Answer>(ref: Ref, run: Use<Answer>): Promise<Answer | Refused<Reason>> {
        if (!isOwner(viewer)) return sources.once(ref, run)
        const opened = await sources.take(ref)
        return 'reason' in opened ? opened : run(opened)
      }
      return {
        open: (source) =>
          from(source, (ref) => (isOwner(viewer) ? sources.open(ref) : sources.once(ref, async (opened) => opened))),
        survey: (source, fields) =>
          from(source, (ref) => using(ref, ({ planned }) => recountImportSource(planned, fields))),
        preview: (source, mapping) =>
          from(source, (ref) =>
            using(ref, ({ planned }) => previewImport(seen, environment, planned, mapping, processLanguage()))
          ),
        run: (source, mapping, watching) =>
          from(source, async (ref) => {
            if ([...writing].some((other) => samePath(other, environment, pathPlatform)))
              return { reason: 'busy' as const }
            writing.add(environment)
            try {
              const importing = isOwner(viewer) ? sources.importing : sources.once
              return await importing(ref, (opened) =>
                runImport(seen, { environment, source: opened.source, planned: opened.planned }, mapping, {
                  ...{ platform: pathPlatform, language: processLanguage() },
                  ...{ signal: watching?.signal, planned: watching?.planned },
                  progress(done, total) {
                    watching?.progress(done, total)
                    progress.emit({ done, total })
                  }
                })
              )
            } finally {
              writing.delete(environment)
              // Liest neu und zieht die Wächter um, wenn der Import den Basisordner wechselte.
              parts.board.watch.refresh(environment)
            }
          }),
        release() {
          if (isOwner(viewer)) sources.release(holder)
        },
        // Ein Zuhörer, der wirft, bricht weder den Import noch die übrigen ab.
        watch: (listener) =>
          progress.on((step) => {
            try {
              listener(step)
            } catch (error) {
              log.error('Fortschritt eines Imports melden', error)
            }
          })
      }
    }
    return { for: importsOf, dispose: () => sources.dispose() }
  }
}
