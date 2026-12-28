/**
 * Die Ordner, die der Explorer eines Fensters gerade zeigt: je Ordner ein Abonnement beim Dienst der Umgebung
 * (`file-watching.ts`, dateien/95). Hier steht nur, was am Fenster hängt: seine Menge aufgeklappter Ordner, der Zähler
 * seiner Stände und das Ende mit ihm.
 */
import type { AbsolutePath, EntryPath } from '../../shared/brands'
import { explorer } from '../../shared/contract/explorer'
import { WindowPart, type ScopeOf } from '../page/connection-scope'
import { publish } from '../page/publish'
import type { Connection } from '../ports/connection'
import type { Disposable } from '../ports/disposable'
import type { EnvironmentServices, KernelServices } from '../ports/environment-services'
import type { FileWatching } from '../ports/file-watching'

/** Der Teil des Auflösers, den Explorer und Vorschau eines Fensters brauchen. */
export type FileWatchingServices = Pick<EnvironmentServices<Pick<KernelServices, 'fileWatching'>>, 'until'>

/** Hält den Dienst dieser Umgebung für ein Fenster, bis `release`; ohne ihn, wenn die App gerade endet. */
export function fileWatchingIn(services: FileWatchingServices, environment: AbsolutePath) {
  const ending = new AbortController()
  const found = services.until(ending.signal, 'fileWatching', { caller: { kind: 'owner' }, environment })
  return { watching: 'reason' in found ? undefined : found, release: () => ending.abort() }
}

/** Die Ordner, die ein Fenster gerade zeigt. Sie enden mit ihm. */
class ExplorerOfWindow implements Disposable {
  private readonly shown = new Map<EntryPath, Disposable>()
  /** Der Dienst der Umgebung, die das Fenster zeigt. */
  private service?: { environment: AbsolutePath; watching: FileWatching | undefined; release(): void }
  /**
   * Ein Zähler für alle Ordner des Fensters, nicht je Ordner: So wächst er auch für
   * einen Ordner, der zugeklappt und wieder aufgeklappt wird und dabei neu beginnt (architecture/82).
   */
  private revision = 0

  private readonly services: FileWatchingServices
  private readonly contents: Connection
  constructor(services: FileWatchingServices, contents: Connection) {
    this.services = services
    this.contents = contents
  }

  private watchingIn(environment: AbsolutePath): FileWatching | undefined {
    if (this.service?.environment !== environment) {
      this.dispose()
      this.service = { environment, ...fileWatchingIn(this.services, environment) }
    }
    return this.service?.watching
  }

  show(environment: AbsolutePath, folders: readonly EntryPath[]): void {
    const watching = this.watchingIn(environment)
    const wanted = new Set(folders)
    for (const [folder, following] of this.shown) {
      if (wanted.has(folder)) continue
      following.dispose()
      this.shown.delete(folder)
    }
    for (const folder of wanted) {
      if (this.shown.has(folder)) continue
      const following = watching?.folder(folder, (listing) =>
        publish(this.contents, explorer.listing, { ...listing, revision: ++this.revision })
      )
      if (following) this.shown.set(folder, following)
    }
  }

  dispose(): void {
    for (const following of this.shown.values()) following.dispose()
    this.shown.clear()
    this.service?.release()
    delete this.service
  }
}

interface ExplorerWatchParts {
  services: FileWatchingServices
  scopeOf: ScopeOf
}

/** Die Ordner des Explorers je Fenster: Der Zusammenbau baut das einmal, so teilen zwei Zusammenbauten keinen Teil (architecture/99). */
export function createExplorerWatch({ services, scopeOf }: ExplorerWatchParts) {
  const explorers = new WindowPart<ExplorerOfWindow>()

  return {
    /**
     * Ab jetzt zeigt das Fenster genau diese Ordner. Für jeden neuen kommt sein
     * Inhalt, danach bei jeder Änderung. Den übrigen folgt es nicht mehr.
     */
    showExplorerFolders(environment: AbsolutePath, folders: readonly EntryPath[], contents: Connection): void {
      explorers.of(scopeOf(contents), () => new ExplorerOfWindow(services, contents)).show(environment, folders)
    }
  }
}

export type ExplorerWatch = ReturnType<typeof createExplorerWatch>
