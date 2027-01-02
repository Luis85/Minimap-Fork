/**
 * Ob ein Chat ein Ereignis selbst ausgelöst hat (remote-control/138): Dann weckt es ihn nicht. Sicher ist es bei seinen
 * eigenen Läufen; sonst zählt, was er gerade tut. Das Ergebnis der Prüfungen nach dem eigenen Push gilt nie als eigenes:
 * Darauf wartet er. Was hier durchrutscht, begrenzen Abstand und Tagesgrenze der Weckungen.
 */
import { resolve } from 'node:path'
import type { CoreEvent } from '../../shared/contract/events'
import { BRANCH_PUSHED } from '../../shared/workflows/required-filter'
import { asObject } from '../../shared/util/as-object'
import type { NativeItem, RemoteSources } from './sources'
import { recentTools, type ToolEvent } from './wake-file'

/** Ereignisse der Arbeitskopie kommen gesammelt, einige Sekunden nach dem Werkzeug. */
const TAIL_MS = 5_000
/** So lange nach `gh pr …` kann das regelmäßige Lesen von GitHub noch davon berichten. */
const PULL_MS = 15 * 60_000

const COMMENT = 'comment-added'
const PULL_VERBS: Readonly<Record<string, readonly string[]>> = {
  create: ['opened', 'label-added', 'ready-for-review', 'review-requested'],
  edit: ['label-added', 'label-removed', 'review-requested'],
  comment: [COMMENT],
  // `--undo` macht ihn wieder zum Entwurf.
  ready: ['ready-for-review', 'converted-to-draft'],
  'update-branch': ['commit-pushed'],
  review: ['review-submitted'],
  merge: ['merged'],
  close: ['closed']
}
const PUSHED = 'pull-requests.commit-pushed'
const MERGED = 'pull-requests.merged'
const CLOSED = 'pull-requests.closed'

/** Wohin `git push` in diesem Befehl geht: der genannte Zielbranch, sonst der Ordner, dessen Branch es ist. */
function pushOf(command: string, cwd: string): { branch: string } | { folder: string } | undefined {
  const found = /\bgit(?:\s+-C\s+(\S+))?\s+push\b([^\n;&|]*)/.exec(command)
  if (!found) return undefined
  const [, folder, rest = ''] = found
  const [, spec = ''] = rest.split(/\s+/).filter((word) => word && !word.startsWith('-') && !/[<>]/.test(word))
  const branch = spec.replace(/^.*:/, '').replace(/^\+?(?:refs\/heads\/)?/, '')
  if (branch && branch !== 'HEAD' && !/["'$]/.test(branch)) return { branch }
  const [, moved = ''] = /^\s*cd\s+([^\s;&|"'$]+)\s*&&/.exec(command) ?? []
  return { folder: resolve(cwd, moved, folder ?? '') }
}

/** Was nur ein Werkzeug von Minimap auslöst, kein Befehl und keine Datei. */
const BY_TOOL = ['inbox', 'workflow', 'access', 'interactions', 'canvas', 'extension']

export function ownDoings(
  { entry, snapshot }: Pick<NativeItem, 'entry' | 'snapshot'>,
  now: () => number,
  branchOf: RemoteSources['branchOf']
) {
  const { environment, cwd } = entry
  const { sessionId } = snapshot
  const tools = recentTools(({ action }) => action !== 'read', TAIL_MS)
  let pulls: { names: readonly string[]; number?: string | undefined; branch?: string; until: number }[] = []

  /** Lässt sich der Branch nicht nennen, gilt der Push nicht als eigener: Lieber weckt er einmal zu viel. */
  async function pushed({ target = '', cwd: at }: ToolEvent): Promise<void> {
    const until = now() + PULL_MS
    const push = pushOf(target, at ?? cwd)
    if (!push) return
    const branch = 'branch' in push ? push.branch : await branchOf?.(push.folder)
    if (branch) pulls.push(...[PUSHED, BRANCH_PUSHED].map((name) => ({ names: [name], branch, until })))
  }

  const ownPulls = (name: string, payload: Record<string, unknown>) =>
    pulls.filter(
      ({ names, number, branch, until }) =>
        names.includes(name) &&
        until > now() &&
        (number === undefined || number === payload['number']) &&
        (branch === undefined || branch === payload['branch'])
    )

  /** Der Pfad, von dem das Ereignis handelt: ein Ticket, ein Canvas oder der Ordner einer Datei. */
  function touches({ action, target, cwd: at }: ToolEvent, group: string, payload: Record<string, unknown>): boolean {
    if (action === 'other') return BY_TOOL.includes(group)
    if (target === undefined) return false
    if (group === 'git' || group === 'worktrees') return action === 'command' && /\b(?:git|worktree)\b/.test(target)
    const path = [payload['ticket'], payload['canvas']].find((value) => typeof value === 'string')
    const { folder } = payload
    if (action === 'command') {
      const name = String(path ?? folder ?? '').replace(/^.*\//, '')
      return name !== '' && target.includes(name)
    }
    const written = resolve(at ?? cwd, target)
    if (path !== undefined) return written === resolve(environment, path)
    return typeof folder === 'string' && resolve(written, '..') === resolve(environment, folder)
  }

  return {
    note(tool: ToolEvent): void {
      tools.note(tool)
      const [, verb = '', rest = ''] =
        (tool.action === 'command' && /\bgh\s+pr\s+([\w-]+)([^\n;&|]*)/.exec(tool.target ?? '')) || []
      const said = ['close', 'review'].includes(verb) && /(?:^|\s)(?:--comment|-c)\b/.test(rest) ? [COMMENT] : []
      const names = PULL_VERBS[verb] && [...PULL_VERBS[verb], ...said].map((name) => 'pull-requests.' + name)
      pulls = pulls.filter(({ until }) => until > now())
      if (names) pulls.push({ names, number: /(?:^|\s)#?(\d+)\b/.exec(rest)?.[1], until: now() + PULL_MS })
      if (tool.action === 'command') void pushed(tool)
    },
    /** Der eigene Merge, das eigene Schließen oder ein eigener Commit an einem Pull Request bewegt auch Branches; davon meldet dasselbe Lesen gleich danach. */
    see({ name, payload: given }: Pick<CoreEvent, 'name' | 'payload'>): void {
      if (![MERGED, CLOSED, PUSHED].includes(name)) return
      const payload = asObject(given)
      if (!ownPulls(name, payload).length) return
      for (const branch of name === MERGED ? [payload['base'], payload['branch']] : [payload['branch']])
        if (typeof branch === 'string') pulls.push({ names: [BRANCH_PUSHED], branch, until: now() + PULL_MS })
    },
    /** `live`: Es geschieht gerade; bei Nachgelesenem sagt nur die Session, wessen es ist. */
    caused({ name, payload: given }: Pick<CoreEvent, 'name' | 'payload'>, live: boolean): boolean {
      const payload = asObject(given)
      if (payload['sessionId'] === sessionId) return true
      if (!live) return false
      const own = ownPulls(name, payload)
      // Ein Lesen sieht alle eigenen Pushes davor auf einmal; was danach kommt, ist wieder fremd.
      if (name === BRANCH_PUSHED) pulls = pulls.filter((one) => !own.includes(one))
      // Ein eigener Kommentar erklärt genau einen: Der nächste ist vielleicht die Antwort des Menschen.
      if (name === 'pull-requests.' + COMMENT && own[0])
        pulls = pulls.map((one) =>
          one === own[0] ? { ...one, names: one.names.filter((each) => each !== name) } : one
        )
      const [group = ''] = name.split('.')
      return own.length > 0 || tools.all().some((tool) => touches(tool, group, payload))
    },
    dispose: tools.dispose
  }
}
