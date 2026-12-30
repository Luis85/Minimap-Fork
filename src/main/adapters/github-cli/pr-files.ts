/**
 * Die Dateien eines Pull Requests, je Stand einmal geholt (remote-control/373): Kommen sie für eine Antwort zu spät, lädt
 * der Abruf weiter, und die nächste Frage findet sie vor. Zu einem festen Paar von Commits ändern sie sich nicht mehr.
 * Darum endet er an seiner eigenen Frist und nicht mit dem, der zuerst fragte.
 */
import type { LocalChanges } from '../../ports/pull-request-platform'
import type { GitHubCall } from './command'

/** `gh`: die Aufrufe dieses Abrufs. */
type Load = (gh: GitHubCall) => Promise<LocalChanges | undefined>
export type PullFiles = (state: string, load: Load) => Promise<LocalChanges | undefined>

/** Eine Dateiliste kann mehrere Megabyte groß sein. */
const MOST = 3
/** So lange darf er höchstens laden. */
const OWN_LIMIT_MS = 120_000

/** `until`: Aufrufe, die mit diesem Signal enden. */
export function pullFiles(until: (signal: AbortSignal) => GitHubCall): PullFiles {
  const reads = new Map<string, ReturnType<Load>>()
  return async (state, load) => {
    const before = await reads.get(state)
    if (before) return before
    const read = load(until(AbortSignal.timeout(OWN_LIMIT_MS)))
    reads.set(state, read)
    const [oldest] = reads.keys()
    if (reads.size > MOST && oldest !== undefined) reads.delete(oldest)
    // Scheiterte oder endete der Abruf, fragt der nächste neu.
    const drop = () => reads.get(state) === read && reads.delete(state)
    void read.then((changes) => changes ?? drop(), drop)
    return read
  }
}
