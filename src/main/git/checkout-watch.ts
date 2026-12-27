/**
 * Beobachtet den Checkout einer Umgebung für die Statusleiste (ADR 0017), den Strom
 * `git.watch-checkout` und die Ereignisse `git.*`: ein
 * `git status` je Umgebung, das nächste erst nach dem Ende des vorigen, seltener,
 * solange sich nichts ändert. Ohne nutzbares Git startet der Wächter nichts
 * weiter und meldet nichts, bis jemand neu nachsehen lässt; die Statusleiste zeigt dann nur den Branch.
 */
import type { AbsolutePath } from '../../shared/brands'
import path from 'node:path'
import { locateGit } from '../../shared/git/git-location'
import {
  OPERATION_MARKERS,
  operationFrom,
  parseCheckoutStatus,
  sameCheckout,
  type CheckoutStatus
} from '../../shared/git/checkout-status'
import {
  checkoutIdOf,
  headOfStatus,
  statusWordOf,
  upstreamWordOf,
  type CheckoutFacts
} from '../../shared/git/checkout-facts'
import { gitVersionSuffices } from '../../shared/git/git-version'
import { uncommittedOf } from '../../shared/git/worktree-details'
import { poll } from '../../shared/util/follow'
import type { ScopeOf } from '../page/connection-scope'
import type { GitCli } from '../ports/git-cli'
import type { GitFiles } from '../ports/git-files'
import type { Connection } from '../ports/connection'
import { createEnvironmentWatch, type EnvironmentWatcher, type FollowEnvironment } from './environment-watch'
import { createNextLooks } from './next-look'
import type { OpenRows } from '../ports/repository-view'

/** Der Grundabstand; ohne Änderung wächst er bis aufs Vierfache (`poll`). */
const CHECK_MS = 2_000

/** Was der Wächter von außen braucht. */
export interface CheckoutSources {
  cli: Pick<GitCli, 'version' | 'status'>
  files: Pick<GitFiles, 'kind' | 'readText'>
}

/** Was ein Blick fand. */
export interface CheckoutLook {
  status: CheckoutStatus
  facts: CheckoutFacts | null
  /** Die Ausgabe von `git status`, aus der beides stammt. */
  output: string
}

/**
 * Der Zustand eines Blicks ohne die Dateien, die für den Aufrufer zu sind (git/12): Sie zählen nicht mit. Aus derselben
 * Ausgabe, ohne ein zweites `git status`: Das könnte scheitern oder etwas anderes sehen als der Wächter.
 */
export async function checkoutSeenBy({ status, output }: CheckoutLook, open: OpenRows): Promise<CheckoutStatus | null> {
  const listed = uncommittedOf(output)
  if (!listed) return null
  const seen = await open(listed.files)
  const conflicts = seen.filter(({ change }) => change === 'conflict').length
  return { ...status, changes: seen.length - conflicts, conflicts }
}

/** Reicht das `git` im PATH? Fehlt es oder ist es zu alt, nein. */
export async function gitUsable(cli: Pick<GitCli, 'version'>): Promise<boolean> {
  const run = await cli.version()
  return !('reason' in run) && run.exitCode === 0 && gitVersionSuffices(run.stdout)
}

/**
 * Der Zustand des Checkouts, zu dem `start` gehört; `null` ohne Repo und bei
 * jedem Fehler des Aufrufs. Nie „sauber“, wenn Git nichts Lesbares sagt.
 */
export async function readCheckout(
  start: string,
  sources: CheckoutSources,
  paths: path.PlatformPath = path
): Promise<CheckoutStatus | null> {
  return (await readCheckoutLook(start, sources, paths))?.status ?? null
}

/**
 * Die Marken im Git-Ordner: die Sperre des Index und die Dateien einer laufenden Operation. Je ein `stat`.
 */
async function markersIn(gitDir: string, files: GitFiles, paths: path.PlatformPath): Promise<Set<string>> {
  const present = new Set<string>()
  for (const name of ['index.lock', ...OPERATION_MARKERS.map((marker) => marker.name)]) {
    if (await files.kind(paths.join(gitDir, name))) present.add(name)
  }
  return present
}

const sameSet = (a: ReadonlySet<string>, b: ReadonlySet<string>): boolean =>
  a.size === b.size && [...a].every((name) => b.has(name))

/**
 * Ein Blick: der Zustand für die Statusleiste und, aus derselben Ausgabe von `git status`, was die Ereignisse `git.*`
 * brauchen (architecture/131): Arbeitskopie, Branch, Commit, Zustand und Upstream als Wörter. Die Fakten nur, wenn
 * der Stand feststeht: Hält ein anderes `git` die Sperre des Index oder ändern sich die Marken einer Operation
 * während des Lesens (ein Merge schreibt noch), wäre es ein Zwischenstand, und der wird kein Ereignis. Dieselben
 * Fakten liest `api.git.state` (`./checkout-state.ts`, architecture/132).
 */
export async function readCheckoutLook(
  start: string,
  { cli, files }: CheckoutSources,
  paths: path.PlatformPath = path
): Promise<CheckoutLook | null> {
  const gitDir = (await locateGit(start, files, paths).catch(() => undefined))?.gitDir
  if (!gitDir) return null
  const before = await markersIn(gitDir, files, paths)
  const run = await cli.status(start)
  if ('reason' in run || run.exitCode !== 0) return null
  const counts = parseCheckoutStatus(run.stdout)
  if (!counts) return null
  const present = await markersIn(gitDir, files, paths)
  const status = { ...counts, operation: operationFrom(present) }
  const settled = !present.has('index.lock') && sameSet(before, present)
  const head = settled ? headOfStatus(run.stdout) : undefined
  const facts = head && {
    checkout: checkoutIdOf(gitDir),
    ...head,
    status: statusWordOf(status),
    upstream: upstreamWordOf(status)
  }
  return { status, facts: facts ?? null, output: run.stdout }
}

/** Wer erfährt, was jeder Blick fand, auch ohne Änderung für die Statusleiste: die Ereignisse `git.*`. */
interface CheckoutObserver {
  /** Ein Wächter der Umgebung beginnt; `close`, wenn er endet. */
  open(environmentPath: AbsolutePath): { seen(facts: CheckoutFacts | null): void; close(): void }
}

/**
 * Meldet den Zustand und danach jede Änderung. Ohne nutzbares Git `null`, dann nichts mehr, bis `now` danach fragt: So
 * findet er ein inzwischen installiertes Git.
 */
export function watchCheckout(
  environmentPath: AbsolutePath,
  show: (checkout: CheckoutStatus | null) => void,
  sources: CheckoutSources,
  checkMs = CHECK_MS,
  /** Ein Blick fand nichts Neues (`next-look.ts`). */
  unchanged: () => void = () => undefined,
  /** Was jeder Blick fand, auch ein neuer Commit auf sauberem Stand, den die Statusleiste nicht zeigt. */
  seen: (facts: CheckoutFacts | null, look: CheckoutLook | null) => void = () => undefined
): EnvironmentWatcher {
  let closed = false
  let checking = false
  let poller: ReturnType<typeof poll<CheckoutStatus | null>> | undefined
  function follow(): void {
    poller = poll<CheckoutStatus | null>({
      async look() {
        const look = await readCheckoutLook(environmentPath, sources)
        if (!closed) seen(look?.facts ?? null, look)
        return look?.status ?? null
      },
      same: sameCheckout,
      async apply(checkout, live) {
        if (live()) show(checkout)
        return true
      },
      unchanged,
      ms: checkMs,
      // `readCheckout` wirft nicht; was doch fliegt, kommt beim nächsten Mal wieder.
      failed: () => undefined
    })
  }
  function check(): void {
    if (closed || checking) return
    checking = true
    void gitUsable(sources.cli)
      .catch(() => false)
      .then((usable) => {
        checking = false
        if (closed) return
        if (usable) follow()
        else show(null)
      })
  }
  check()
  return {
    now: () => (poller ? poller.now() : check()),
    close() {
      closed = true
      poller?.close()
    }
  }
}

/** Der Zustand des Checkouts je Umgebung: Der Zusammenbau baut das einmal, so teilen zwei Zusammenbauten keinen Teil (architecture/99). */
export function createCheckoutWatch(sources: CheckoutSources, observer?: CheckoutObserver) {
  const looks = createNextLooks('checkout')
  const checkouts = createEnvironmentWatch<CheckoutLook | null>((environment, looked) => {
    const observation = observer?.open(environment)
    const watch = watchCheckout(
      environment,
      // Ohne nutzbares Git gibt es keinen Blick; jeden anderen Stand meldet schon der Blick selbst.
      (status) => (status ? undefined : looked(null)),
      ...([sources, CHECK_MS] as const),
      () => looks.unchanged(environment),
      (facts, look) => {
        observation?.seen(facts)
        looked(look)
      }
    )
    return {
      now: watch.now,
      close() {
        watch.close()
        observation?.close()
      }
    }
  })
  /** Nur was sich am Zustand ändert, je Zuhörer. */
  const follow: FollowEnvironment<CheckoutStatus | null> = (environment, seen = () => undefined) => {
    let last: { status: CheckoutStatus | null } | undefined
    return checkouts.follow(environment, (look) => {
      const status = look?.status ?? null
      if (last && sameCheckout(last.status, status)) return
      last = { status }
      seen(status)
    })
  }
  return {
    /**
     * Folgt dem Checkout der Umgebung: erst der Stand, danach jede Änderung. Auch eine offene Umgebung ohne Fenster folgt
     * ihm (workflow-board/77), damit der Beobachter erfährt, was sich tut; es gibt nie zwei Abfragen.
     */
    follow,
    /**
     * Jeder Blick, auch einer ohne Änderung an den Zahlen (git/12): Für einen Aufrufer, der nicht jede Datei sieht, kann
     * sich dann doch etwas getan haben.
     */
    followLooks: checkouts.follow,
    /** Der Zustand der Umgebung gilt nicht mehr, etwa nach einem Wechsel des Branches: gleich nachsehen. */
    refreshGitCheckout: checkouts.now,
    /** Die Installation von Git ist eine andere: Alle Wächter sehen gleich nach. */
    installationChanged: checkouts.allNow,
    /** Das Fenster erfährt einmal auch einen Blick, der nichts Neues fand (`git.looked`). */
    announceNextLook: (environment: AbsolutePath, page: Connection, scopeOf: ScopeOf): void =>
      looks.want(environment, page, scopeOf),
    /** Beendet die Wächter aller Umgebungen: mit dem Haupt-Teil der Erweiterung Git (architecture/130). */
    dispose() {
      checkouts.dispose()
      looks.dispose()
    }
  }
}

export type GitCheckoutWatch = ReturnType<typeof createCheckoutWatch>
