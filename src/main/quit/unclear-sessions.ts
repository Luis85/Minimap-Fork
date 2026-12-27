/**
 * Ob in den offenen Umgebungen eine Session läuft, und wenn das nicht feststeht, woran es liegt (E263, E292,
 * agenten-zugriff/68). Getrennt nach dem, was nur die Abfrage von `claude` offen lässt, und allem anderen: Fehlt `claude`
 * sicher auf dem Rechner, läuft keine seiner Sessions, und nur das Erste gilt dann nicht mehr.
 */
import { FIRST_ACCOUNT } from '../../shared/accounts/account'
import type { NotCheckedCause } from '../../shared/agent-api/own-commands'
import { DEFAULT_PROVIDER_ID } from '../../shared/agent-provider'
import type { Session } from '../../shared/session'
import type { Logger } from '../ports/logger'
import { runningAmong, type CountedSessions } from './quit'

/** Was das Beenden von den Sessions braucht. */
interface OpenSessions {
  openWindowSessions(options: { fresh: boolean }): Promise<Session[]>
  statusKnown(): boolean
  /** Was über den Status je Konto von Claude nicht bekannt ist; `undefined`: Noch fragte niemand. */
  statusGaps():
    | {
        /** Die Konten, über deren Sessions gerade nichts gilt. */
        unanswered: ReadonlySet<string>
        /** Die Konten, bei denen auch ohne gelistete Session eine laufen kann. */
        open: ReadonlySet<string>
        /** Die Konten, deren noch geltender Stand einen nicht lesbaren Eintrag enthält. */
        unreadable: ReadonlySet<string>
        causes: ReadonlyMap<string, NotCheckedCause>
      }
    | undefined
  /** Die Konten von Claude, die in der zuletzt gelesenen Liste der Sessions fehlen. */
  unlistedAccounts(): readonly string[]
  asksStatus(): boolean
}

export interface SessionParts {
  sessions: OpenSessions
  terminals: CountedSessions['terminals']
  /** Ist dieses Konto von Claude in Minimap eingeschaltet? Ausgeschaltet zählt nur, was als laufend bekannt ist. */
  claudeOn(account: string): boolean
  /** Ist eine Umgebung offen, auch hinter einem Fenster im Tray oder ganz ohne? Nur ihre Sessions zählen. */
  environmentOpen(): boolean
  log: Pick<Logger, 'error'>
}

/** Warum nicht feststeht, ob eine Session läuft. */
export interface Unclear {
  /** Woran die Abfrage von `claude` je Konto scheitert; gilt nicht, wenn `claude` sicher fehlt. */
  claude: readonly NotCheckedCause[]
  /** Der Teil davon, der auch ohne `claude` gilt: Ein bekannter Stand mit einem nicht lesbaren Eintrag geht vor, solange er gilt. */
  standing: readonly NotCheckedCause[]
  /** Offen auch ohne `claude`: Die Liste der Sessions ist nicht gelesen, oder ein anderer Anbieter antwortet nicht. */
  other: boolean
}

/**
 * Sagte die Liste nichts über diese Session, etwa weil nur ihr Konto nicht antwortete? Steht sie darin ohne Status, ist
 * sie gestoppt, gescheitert oder gerade fertig (`track` in `listed-activity.ts`); einen Ort hat sie dann.
 */
const untold = ({ status, location }: Session): boolean =>
  status === undefined && (location === undefined || location === 'app')

const accountOf = ({ account }: Session): string => account ?? FIRST_ACCOUNT.id
const ofClaude = ({ providerId }: Session): boolean => (providerId ?? DEFAULT_PROVIDER_ID) === DEFAULT_PROVIDER_ID

/**
 * `all`: die gelesenen Sessions, `undefined`, wenn sich gar keine lesen ließ. War der Status eines Kontos bekannt und
 * ging verloren, ist er auch ohne gelistete Session offen: Eine laufende im Hintergrund hat anfangs kein Transkript
 * (KERN33-12). Antwortete ein Konto nie, nur wenn es Sessions hat oder seine Liste nicht gelesen ist; sonst hielte ein
 * Rechner ohne Claude den Kern für immer.
 */
function unclearAmong(all: readonly Session[] | undefined, parts: SessionParts): Unclear | undefined {
  const { sessions, claudeOn } = parts
  const gaps = sessions.statusGaps()
  const counted = (all ?? []).filter(({ archived }) => !archived)
  const unknown = (session: Session) => !sessions.statusKnown() || untold(session)
  const accounts = new Set(
    counted
      .filter((session) => ofClaude(session) && (unknown(session) || !!gaps?.unanswered.has(accountOf(session))))
      .map(accountOf)
  )
  const unlisted = parts.environmentOpen() ? sessions.unlistedAccounts() : []
  if (parts.environmentOpen()) for (const account of gaps?.open ?? []) accounts.add(account)
  for (const account of gaps?.unanswered ?? []) if (!all || unlisted.includes(account)) accounts.add(account)
  const causes = (among: readonly string[]) => among.map((account) => gaps?.causes.get(account) ?? 'sessions-unknown')
  const open = [...accounts].filter(claudeOn)
  const claude = causes(open)
  const standing = causes(open.filter((account) => gaps?.unreadable.has(account)))
  const other = !all || unlisted.some(claudeOn) || counted.some((session) => !ofClaude(session) && unknown(session))
  return claude.length || other ? { claude, standing, other } : undefined
}

/** `true`: Eine Session läuft. `undefined`: Es läuft keine. */
export async function sessionsRun(parts: SessionParts, fresh: boolean): Promise<true | Unclear | undefined> {
  const { sessions, terminals, log } = parts
  const all = await sessions.openWindowSessions({ fresh }).catch((error: unknown) => {
    log.error('core.held.sessions', error)
    return undefined
  })
  if (all && runningAmong(all, terminals).length > 0) return true
  // Erst nach dem Lesen fragen: Währenddessen kann der Stand verloren gehen. Fragt Minimap keinen Agenten, ist nichts
  // unbekannt.
  return sessions.asksStatus() ? unclearAmong(all, parts) : undefined
}
