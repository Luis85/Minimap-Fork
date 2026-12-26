/**
 * Ob ein Chat ein Ereignis selbst ausgelöst hat (remote-control/138): Dann weckt es ihn nicht. Sicher ist es bei seinen
 * eigenen Läufen; sonst zählt, was er gerade tut. Das Ergebnis der Prüfungen nach dem eigenen Push gilt nie als eigenes:
 * Darauf wartet er. Was hier durchrutscht, begrenzen Abstand und Tagesgrenze der Weckungen.
 */
import { resolve } from 'node:path'
import type { CoreEvent } from '../../shared/contract/events'
import { asObject } from '../../shared/util/as-object'
import type { NativeItem } from './sources'
import { recentTools, type ToolEvent } from './wake-file'

/** Ereignisse der Arbeitskopie kommen gesammelt, einige Sekunden nach dem Werkzeug. */
const TAIL_MS = 5_000
/** So lange nach `gh pr …` kann das regelmäßige Lesen von GitHub noch davon berichten. */
const PULL_MS = 15 * 60_000

const PULL_VERBS: Readonly<Record<string, readonly string[]>> = {
  create: ['opened', 'label-added', 'ready-for-review'],
  edit: ['label-added'],
  ready: ['ready-for-review'],
  review: ['review-submitted'],
  merge: ['merged']
}
/** Was nur ein Werkzeug von Minimap auslöst, kein Befehl und keine Datei. */
const BY_TOOL = ['inbox', 'workflow', 'access', 'interactions', 'canvas', 'extension']

export function ownDoings({ entry, snapshot }: Pick<NativeItem, 'entry' | 'snapshot'>, now: () => number) {
  const { environment, cwd } = entry
  const { sessionId } = snapshot
  const tools = recentTools(({ action }) => action !== 'read', TAIL_MS)
  let pulls: { names: readonly string[]; number: string | undefined; until: number }[] = []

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
        (tool.action === 'command' && /\bgh\s+pr\s+(\w+)([^\n;&|]*)/.exec(tool.target ?? '')) || []
      const names = PULL_VERBS[verb]?.map((name) => 'pull-requests.' + name)
      pulls = pulls.filter(({ until }) => until > now())
      if (names) pulls.push({ names, number: /(?:^|\s)#?(\d+)\b/.exec(rest)?.[1], until: now() + PULL_MS })
    },
    /** `live`: Es geschieht gerade; bei Nachgelesenem sagt nur die Session, wessen es ist. */
    caused({ name, payload: given }: Pick<CoreEvent, 'name' | 'payload'>, live: boolean): boolean {
      const payload = asObject(given)
      if (payload['sessionId'] === sessionId) return true
      if (!live) return false
      const own = pulls.some(
        ({ names, number, until }) =>
          names.includes(name) && until > now() && (number === undefined || number === payload['number'])
      )
      const [group = ''] = name.split('.')
      return own || tools.all().some((tool) => touches(tool, group, payload))
    },
    dispose: tools.dispose
  }
}
