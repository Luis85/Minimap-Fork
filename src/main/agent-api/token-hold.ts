/**
 * Der Bereich eines Tokens je Session (agenten-zugriff/25, ADR 0047): Es kann enger sein als seine Session, nie weiter.
 * Mit Lauf (`CallerRun`) gilt es für Operationen nur für eigene Läufe (`callers: 'own-runs'`, die Interaktionsseiten)
 * nur aus dem Arbeitsordner des Laufs, für alle übrigen aus der Umgebung samt ihren Worktrees, auch denen neben ihr:
 * So behält ein Agent, der in einem Worktree arbeitet, seinen Zugang. Ordner werden in kanonischer Form (realpath)
 * verglichen; ein Aufruf aus einem fremden Ordner beendet das Token nicht. Ein dauerhaftes Token (Session im Terminal,
 * `claude --bg` oder Codex, Pro-Modus) gilt für die übrigen Operationen aus jedem Ordner. Bei `claude --bg` kennt es
 * seine Session erst nach dem Start: `bind` nennt sie nach, bis dahin wartet jeder Aufruf. Ein Token ohne Lauf hat keinen
 * Bereich, aber denselben Halt. Endet ein Token, brechen seine offenen Aufrufe über `ended` ab, und seine Ströme enden.
 *
 * Das Tor (`./gate.ts`) fragt den Halt bei jedem Aufruf. Er hängt am erkannten Aufrufer, damit kein Gesicht ihn
 * vergisst, und geht nicht an Handler oder Register weiter.
 */
import type { CallerRun, HeldCaller } from '../../shared/agent-api/caller'
import type { AbsolutePath, SessionId } from '../../shared/brands'
import { containsPath, type PathPlatform } from '../../shared/path-containment'

/** Wie Ordner verglichen werden: die kanonische Form (`undefined`, wenn es den Ordner nicht gibt) und das System. */
export interface FolderForm {
  canonical(path: string): Promise<string | undefined>
  readonly platform: PathPlatform
  /** Die Worktrees einer Umgebung, bei jedem Aufruf neu gefragt; ohne zählt nur ihr Ordner. */
  rootsOf?(environment: AbsolutePath): readonly string[]
}

/** Was das Tor von einem Token wissen muss. */
export interface TokenHold {
  /** Bricht ab, sobald das Token endet. */
  readonly ended: AbortSignal
  /**
   * Gilt das Token aus dem Ordner des Aufrufs? `run`: nur aus dem Arbeitsordner des Laufs; `environment`: aus der
   * Umgebung samt Worktrees. Ohne Ordner nie; ein Token ohne Lauf gilt überall.
   */
  inside(folder: string | undefined, reach: 'run' | 'environment'): Promise<boolean>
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

/** Die kanonische Form eines Ordners; ein Fehler zählt wie ein Ordner, den es nicht gibt. */
const canonicalOf = ({ canonical }: FolderForm, path: string): Promise<string | undefined> =>
  canonical(path).catch(() => undefined)

/** Liegt der Ordner in einem dieser Ordner? Sie sind schon kanonisch, er wird es hier. */
async function insideOf(roots: readonly (string | undefined)[], folder: string, folders: FolderForm): Promise<boolean> {
  const asked = await canonicalOf(folders, folder)
  return asked !== undefined && roots.some((root) => root !== undefined && containsPath(root, asked, folders.platform))
}

/** Die Ordner einer Umgebung in kanonischer Form: sie selbst und ihre Worktrees. */
const environmentRoots = (environment: AbsolutePath, folders: FolderForm) =>
  Promise.all([environment, ...(folders.rootsOf?.(environment) ?? [])].map((root) => canonicalOf(folders, root)))

/**
 * Gehört ein Ordner, den der Mensch mit `--folder` nannte, zum Aufrufer (REL-143)? Es zählt derselbe Bereich wie bei
 * einem Token mit Lauf: die Umgebung samt Unterordnern und Worktrees, dazu der Arbeitsordner des Laufs.
 */
export async function belongsToCaller(folder: string, caller: HeldCaller, folders: FolderForm): Promise<boolean> {
  const workdir = caller.kind === 'minimap-agent' && caller.run ? [canonicalOf(folders, caller.run.workdir)] : []
  const roots = await Promise.all([environmentRoots(caller.environment, folders), Promise.all(workdir)])
  return insideOf(roots.flat(), folder, folders)
}

export function createTokenHold(
  {
    run,
    sessionId,
    environment
  }: { run?: CallerRun | undefined; sessionId?: SessionId | undefined; environment: AbsolutePath },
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
  const workdir = run && folders && canonicalOf(folders, run.workdir)
  return {
    ended: life.signal,
    async inside(folder, reach) {
      if (!run || (lasting && reach === 'environment')) return true
      if (!folders || folder === undefined) return false
      // Der Arbeitsordner gehört immer dazu.
      const wider = reach === 'run' ? [] : await environmentRoots(environment, folders)
      return insideOf([await workdir, ...wider], folder, folders)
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
