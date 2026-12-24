/**
 * Der Bereich eines Tokens je Session (agenten-zugriff/25, ADR 0047): Es kann enger sein als seine Session, nie weiter.
 * Ein Token mit Lauf (`TokenRun`) gilt nur aus dem Arbeitsordner des Laufs, verglichen in kanonischer Form (realpath)
 * wie bisher im Gateway der Interaktionen; ein Aufruf aus einem fremden Ordner beendet es nicht. Ein dauerhaftes Token
 * (Start mit `claude --bg`) kennt seine Session erst nach dem Start: `bind` nennt sie nach, bis dahin wartet jeder
 * Aufruf. Endet das Token, brechen seine offenen Aufrufe über `ended` ab.
 *
 * Das Tor (`./gate.ts`) fragt den Halt bei jedem Aufruf. Er hängt am erkannten Aufrufer, damit kein Gesicht ihn
 * vergisst, und geht nicht an Handler oder Register weiter.
 */
import type { CallerRun } from '../../shared/agent-api/caller'
import type { SessionId } from '../../shared/brands'
import { containsPath, type PathPlatform } from '../../shared/path-containment'

/** Wie Ordner verglichen werden: die kanonische Form (`undefined`, wenn es den Ordner nicht gibt) und das System. */
export interface FolderForm {
  canonical(path: string): Promise<string | undefined>
  readonly platform: PathPlatform
}

/** Was das Tor von einem Token mit Bereich wissen muss. */
export interface TokenHold {
  /** Bricht ab, sobald das Token endet. */
  readonly ended: AbortSignal
  /** Liegt der Ordner des Aufrufs im Arbeitsordner des Laufs? Ohne Ordner nie; ein Token ohne Lauf gilt überall. */
  inside(folder: string | undefined): Promise<boolean>
  /**
   * Die Session des Tokens, bei einem dauerhaften erst, sobald `bind` sie nennt; `undefined`, wenn vorher das Token
   * endet oder `signal` abbricht. Ein Lauf, der seine Session nicht nannte, wartet nicht.
   */
  session(signal: AbortSignal): Promise<{ readonly sessionId?: SessionId } | undefined>
}

/** Der Halt mit den Enden, die nur der Speicher der Tokens bedient. */
interface OwnedHold extends TokenHold {
  bind(sessionId: SessionId): void
  end(): void
}

export function createTokenHold(
  { run, sessionId }: { run?: CallerRun | undefined; sessionId?: SessionId | undefined },
  folders: FolderForm | undefined,
  lasting: boolean
): OwnedHold {
  const life = new AbortController()
  type Named = { readonly sessionId?: SessionId }
  let name: (session: Named) => void = () => undefined
  const named = new Promise<Named>((resolve) => (name = resolve))
  if (sessionId !== undefined) name({ sessionId })
  else if (!lasting) name({})
  // Beim Ausgeben gelesen: Ein Verweis, den der Lauf später umhängt, verschiebt den Bereich nicht.
  const root = run && folders?.canonical(run.workdir).catch(() => undefined)
  return {
    ended: life.signal,
    async inside(folder) {
      if (!run) return true
      if (!folders || folder === undefined) return false
      const [workdir, asked] = await Promise.all([root, folders.canonical(folder).catch(() => undefined)])
      return workdir !== undefined && asked !== undefined && containsPath(workdir, asked, folders.platform)
    },
    async session(signal) {
      const stop = AbortSignal.any([signal, life.signal])
      if (stop.aborted) return undefined
      let done: () => void = () => undefined
      const stopped = new Promise<undefined>((resolve) => (done = () => resolve(undefined)))
      stop.addEventListener('abort', done, { once: true })
      try {
        return await Promise.race([stopped, named])
      } finally {
        stop.removeEventListener('abort', done)
      }
    },
    bind: (id) => name({ sessionId: id }),
    end: () => life.abort()
  }
}
