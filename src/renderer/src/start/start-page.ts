/**
 * Die Entscheidungen der Startseite, ohne Vue: welche Karten sie zeigt, wie
 * viele Ordner dich brauchen und wohin die Pfeiltasten den Fokus tragen.
 * `StartPage.vue` stellt nur dar.
 */
import { readableError, type ReadableError } from '../errors/readable-error'
import type { RecentEnvironment } from '../../../shared/environment'
import type { Messages } from '../../../shared/i18n'
import type { SandboxChangesReply } from '../../../shared/sandbox/changes'
import type { SandboxFailure, SandboxReply } from '../../../shared/sandbox/model'
import type { SessionOverview, SessionOverviews } from '../../../shared/session'

/** So lange gilt „Rückgängig“ nach dem Entfernen eines Eintrags (U19). */
export const UNDO_MS = 8000

/** Ein Sandbox-Projekt ließ sich nicht anlegen; `error` nur, wenn schon der Aufruf scheiterte. */
interface SandboxNotCreated {
  action: 'sandboxFailed'
  reason: SandboxFailure
  error?: ReadableError
}

/** Öffnen, Anlegen, Entfernen oder Rückgängig scheiterte: ein Hinweis über der Liste, die Karten bleiben. */
export type ActionFailure =
  | { action: 'openFailed' | 'forgetFailed' | 'restoreFailed'; error: ReadableError }
  | SandboxNotCreated

/** Legt eine Sandbox an; `undefined`, wenn sie offen ist, sonst der Hinweis. */
export async function sandboxFailure(create: () => Promise<SandboxReply>): Promise<SandboxNotCreated | undefined> {
  try {
    const reply = await create()
    return 'reason' in reply ? { action: 'sandboxFailed', reason: reply.reason } : undefined
  } catch (error) {
    return { action: 'sandboxFailed', reason: 'failed', error: readableError(error) }
  }
}

/** Der Satz zu einem Hinweis. */
export const failureText = (t: Messages, failure: ActionFailure): string =>
  failure.action === 'sandboxFailed' ? t.sandbox.failed[failure.reason] : t.start[failure.action](failure.error.text)

interface StartCard {
  environment: RecentEnvironment
  /** Die Übersicht der Sessions, soweit es schon eine gibt. */
  overview: SessionOverview | undefined
  /** Nur an einer Sandbox, und erst, wenn die Antwort da ist. */
  changes: SandboxChangesReply | undefined
}

/** Jede Umgebung mit ihrer Übersicht; ohne Liste (noch nicht geladen) gibt es keine Karten. */
export function startCards(
  environments: RecentEnvironment[] | undefined,
  overviews: SessionOverviews,
  changes: Readonly<Record<string, SandboxChangesReply>> = {}
): StartCard[] | undefined {
  return environments?.map((environment) => ({
    environment,
    overview: overviews[environment.path],
    changes: changes[environment.path]
  }))
}

/** „Unverändert“ nur, wenn es feststeht. */
export function changesText(t: Messages, changes: SandboxChangesReply): string {
  if ('reason' in changes) return t.sandbox.changesUnknown
  return changes.total === 0 ? t.sandbox.unchanged : t.sandbox.changes(changes.total)
}

/** Wie viele Ordner eine Session haben, die dich braucht; ein fehlender Ordner zählt nicht. */
export function needYouCount(cards: StartCard[] | undefined): number {
  return (
    cards?.filter(({ environment, overview }) => !environment.missing && overview?.status === 'needs-you').length ?? 0
  )
}

/** Die Liste ist geladen und leer. */
export const noEnvironments = (environments: RecentEnvironment[] | undefined): boolean => environments?.length === 0

/** Die Zahlen fehlen, obwohl es Karten gibt, die sie zeigen würden. */
export const overviewFailed = (unavailable: boolean, cards: StartCard[] | undefined): boolean =>
  unavailable && !!cards?.length

/** Nach dem Entfernen bekommt der Eintrag an derselben Stelle den Fokus, beim letzten der davor. */
export const indexAfterForget = (index: number, count: number): number => Math.min(index, count - 1)

/** `aria-keyshortcuts` kennt „Meta“ und „Control“ statt „Cmd“ und „Ctrl“. */
export const ariaShortcut = (command: string): string => command.replace('Cmd', 'Meta').replace('Ctrl', 'Control')
