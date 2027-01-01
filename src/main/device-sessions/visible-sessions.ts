/**
 * Welche Sessions das Handy sieht (remote-control/08): jede laufende dieses Rechners, die der offenen Projekte und,
 * nur lesbar, die der übrigen. Jede steht einmal da, auch wenn mehrere offene Projekte sie enthalten.
 */
import type { GoesOn } from './resting'
import { basename } from 'node:path'
import type { AbsolutePath } from '../../shared/brands'
import { containsPath, sameFolder } from '../../shared/path-containment'
import type { RemoteRow } from '../../shared/remote'
import { isComplete } from '../../shared/remote/draft'
import { identityOf, visible } from '../../shared/remote/rows'
import type { Session } from '../../shared/session'
import { openRequests } from '../../shared/sessions/native-session'
import { startOf } from '../../shared/util/cut-text'
import type { OpenEnvironment } from '../ports/window-registry'
import type { NativeOrigin } from '../../shared/sessions/native-branch'
import { originsOf, type NativeSessions } from '../sessions'
import { gistOf } from './branches'
import { ideaDraft } from './idea-draft'
import type { RemoteSources } from './sources'

const QUESTION_CHARS = 200
const lineOf = (subject: string): string => startOf(subject.split('\n', 1)[0]!, QUESTION_CHARS)

export interface RemoteTarget {
  /** Das Projekt der Session. */
  environment: OpenEnvironment
  /** Das Projekt ist offen, mit Fenster oder am Server ohne. Nur dann nimmt der Rechner für die Session etwas an. */
  open: boolean
  session: Session
  /** Eine Idee (remote-control/20); sie bleibt auch stehen, wenn ihr Chat gerade nicht läuft. */
  idea?: RemoteRow['idea']
  /** Die offene Anfrage eines nativen Chats. */
  asks?: RemoteRow['asks']
  /** Ein nativer Chat: der erste Satz seiner letzten Antwort und woraus er entstand. */
  gist?: string
  origins?: NativeOrigin[]
}

/** Das Projekt der Session, wenn es offen ist. */
export const openRootOf = (target: RemoteTarget | undefined): AbsolutePath | undefined =>
  target?.open ? target.environment.path : undefined

/**
 * Ob ein Gerät diesen Ordner sehen darf. Auch eine Umgebung über dem Datenordner kann einzelne gesperrte Sessions
 * enthalten. Nur die zentrale Regel kennt die Ausnahmen und löst Verweise auf (E267, E278).
 */
export function folderRule({ dataFolder: rule }: Pick<RemoteSources, 'dataFolder'>) {
  return async (path: string): Promise<boolean> => {
    if (!rule) return true
    const device = { kind: 'device' } as const
    return !(await rule.closed(path, device)) && !(await rule.closed(path, device, { follow: false }))
  }
}

export function remoteSessions(sessions: NativeSessions, sources: RemoteSources, goesOn: GoesOn) {
  const allowedProject = folderRule(sources)

  function allowed(target: RemoteTarget, check = allowedProject): Promise<boolean> {
    return visible(target.session) ? allowedLocation(target, check) : Promise.resolve(false)
  }

  /** Ein Start kann bereits geendet haben, während das Handy noch auf seine Bestätigung wartet. */
  async function allowedLocation({ environment, session }: RemoteTarget, check = allowedProject): Promise<boolean> {
    const paths = new Set([environment.path, session.cwd])
    if (session.worktree !== undefined) paths.add(session.worktree)
    for (const path of paths) if (!(await check(path))) return false
    return true
  }

  const pages = () => sources.registry.environmentPages().filter(({ page }) => !page.isClosed())
  /** Die Projekte, in denen das Handy arbeiten darf. */
  function environments(): readonly OpenEnvironment[] {
    const shown = pages().map(({ environment }) => environment)
    // Wessen Fenster gerade schließt, ist nicht mehr offen, auch wenn das Register es noch kennt.
    const known = new Set(sources.registry.environmentPages().map(({ environment }) => environment.path))
    const windowless = sources.openEnvironments().filter((path) => !known.has(path))
    return [...shown, ...windowless.map(projectAt)]
  }
  const isOpen = (path: string): boolean => environments().some((environment) => environment.path === path)
  /** Die offenen Projekte, jedes einmal, nach dem Namen. */
  const openProjects = (): OpenEnvironment[] =>
    [...new Map(environments().map((environment) => [environment.path, environment])).values()].sort((a, b) =>
      a.name.localeCompare(b.name)
    )

  function projectAt(path: AbsolutePath): OpenEnvironment {
    const known = sources.recentEnvironments().find((recent) => recent.path === path)
    return { path, name: known?.name ?? (basename(path) || path) }
  }

  /** Ein nativer Chat, bei einer Idee mit ihrer offenen Frage. Was `goesOn`, geht auch aus der Ruhe mit der nächsten Nachricht weiter. */
  function chatOf(environment: OpenEnvironment, open: boolean, session: Session): RemoteTarget {
    const found = sessions.find(environment.path, session.id)
    if ('reason' in found) return { environment, open, session }
    const { snapshot, entry } = found.value
    const pending = snapshot.phase === 'active' && !snapshot.control ? openRequests(snapshot) : []
    const [first] = pending
    const asks = first && { asks: { kind: first.kind, subject: lineOf(first.subject) } }
    const asked = pending.find(({ kind }) => kind === 'question')
    const resting = !session.status || session.status === 'ended'
    const shown: Session = resting ? { ...session, status: 'free', location: 'app' } : session
    const gist = gistOf(found.value, sources.promptText)
    const chat = { environment, open, origins: originsOf(entry), ...(gist && { gist }), ...asks }
    if (!entry.idea) return { ...chat, session: goesOn(found.value) ? shown : session }
    return { ...chat, session: shown, idea: asked ? { question: lineOf(asked.subject) } : {} }
  }

  /** Dazu, was der Entwurf einer Idee offen lässt; arbeitet ihr Agent, ist das noch nicht die Frage an den Nutzer. */
  async function withDraft(target: RemoteTarget): Promise<RemoteTarget> {
    const { idea, session, environment } = target
    const found = idea && sessions.find(environment.path, session.id)
    if (!found || 'reason' in found || !found.value.entry.idea) return target
    const draft = await ideaDraft(sources.files, found.value.entry.cwd, found.value.entry.idea)
    const question = idea.question ?? (session.status === 'free' ? draft.open[0] : undefined)
    const complete = !question && isComplete(draft)
    return { ...target, idea: { ...(question && { question }), ...(complete && { complete }) } }
  }

  /** Von zwei offenen Projekten mit derselben Session das, in dessen Fenster sie angehängt ist, sonst das innere. */
  function closer(next: RemoteTarget, before: RemoteTarget): boolean {
    const owner = sources.terminals.terminalOwner(next.session.id)
    const attached = pages().find(({ page }) => page.id === owner?.id)?.environment.path
    if (attached === before.environment.path) return false
    if (attached === next.environment.path) return true
    return containsPath(before.environment.path, next.environment.path, sources.pathPlatform)
  }

  /** Sichtbarkeit, Vorrang und Ordnerprüfungen gelten jeweils für genau einen Abruf. */
  function selection() {
    const found = new Map<string, RemoteTarget>()
    const listed = new Set<string>()
    // Nur innerhalb derselben Liste teilen Sessions die Prüfung ihres Projektordners.
    const checked = new Map<string, Promise<boolean>>()
    function check(path: string) {
      const result = checked.get(path) ?? allowedProject(path)
      checked.set(path, result)
      return result
    }
    async function offer(target: RemoteTarget) {
      const { session } = target
      const identity = identityOf(session)
      // Was ein offenes Projekt kennt, auch archiviert, entscheidet dessen Liste.
      if (!target.open && listed.has(identity)) return
      listed.add(identity)
      if (!(await allowed(target, check))) return
      const before = found.get(identity)
      if (!before || closer(target, before)) found.set(identity, target)
    }

    async function offerOpen(environment: OpenEnvironment) {
      if (!(await check(environment.path))) return
      // Eine bestätigte Teilliste gilt. Ein fehlgeschlagener Abruf darf keine Sessionkennungen verwerfen.
      const other = await sources.list.environmentList(environment.path)
      if (!isOpen(environment.path)) return
      const own = sessions.overview.list(environment.path).sessions.map((session) => chatOf(environment, true, session))
      for (const target of own) await offer(target)
      for (const session of other.sessions) await offer({ environment, open: true, session })
    }
    /** Was außerhalb der offenen Projekte läuft, nur lesbar. */
    async function offerElsewhere() {
      const elsewhere = await sources.list.runningElsewhere()
      for (const { project, session } of elsewhere)
        await offer({ environment: projectAt(project), open: false, session })
      for (const root of sessions.overview.roots()) {
        if (isOpen(root) || !(await check(root))) continue
        for (const session of sessions.overview.list(root).sessions)
          await offer(chatOf(projectAt(root), false, session))
      }
    }
    return { found, offerOpen, offerElsewhere }
  }

  /**
   * Alle Sessions, die das Handy jetzt zeigt, nach einer Kennung, die beim Öffnen und Schließen von Projekten bleibt.
   * `only`: nur die dieser offenen Umgebung, für einen ihrer Pull Requests.
   */
  async function collect(only?: AbsolutePath): Promise<Map<string, RemoteTarget>> {
    const { found, offerOpen, offerElsewhere } = selection()
    const offered = new Set<AbsolutePath>()
    async function offerProjects() {
      const next = openProjects().filter(({ path }) => !offered.has(path) && (only === undefined || path === only))
      for (const environment of next) {
        offered.add(environment.path)
        await offerOpen(environment)
      }
    }
    await offerProjects()
    if (only !== undefined) return found
    await offerElsewhere()
    // Ging inzwischen eines auf, etwa gleich nach dem Start der App, stand es in keinem der beiden Teile.
    await offerProjects()
    await Promise.all([...found].map(async ([key, target]) => found.set(key, await withDraft(target))))
    return found
  }

  /**
   * Der frische Stand einer Session der CLI. Nichts, wenn das Handy sie nicht mehr sehen darf: Sie endete, ist
   * archiviert oder ausgeblendet, oder ihr Projekt ging auf oder zu.
   */
  async function latest(target: RemoteTarget): Promise<Session | undefined> {
    const { environment, open } = target
    if (open !== isOpen(environment.path) || !(await allowed(target))) return
    const identity = identityOf(target.session)
    const session = open
      ? (await sources.list.environmentList(environment.path)).sessions.find((row) => identityOf(row) === identity)
      : (await sources.list.runningElsewhere()).find(
          ({ project, session }) =>
            sameFolder(project, environment.path, sources.pathPlatform) && identityOf(session) === identity
        )?.session
    if (!session || !(await allowed({ ...target, session }))) return
    return open === isOpen(environment.path) ? session : undefined
  }

  return { collect, isOpen, openProjects, latest, chatOf, allowed, allowedLocation, allowedProject }
}
