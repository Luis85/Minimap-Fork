/**
 * Welche Session die gekoppelten Geräte gerade zeigen (remote-control/252). Jedes meldet sich, solange die Seite zu sehen
 * ist; bleibt es still, gilt dort nach kurzer Zeit nichts mehr als offen. Ein Verlauf entsteht nicht: Hier steht je Gerät
 * nur die letzte Meldung, und nur im Speicher.
 *
 * Titel, Status und Projekt liest erst die Frage eines Agenten, über das Tor des Geräts: So gelten Entzug und das Ende der
 * Freigabe sofort.
 */
import { sessionIdFrom, type AbsolutePath } from '../../../shared/brands'
import type { PhoneView } from '../../../shared/agent-api/view'
import { viewTitle } from '../../../shared/agent-api/view'
import { SIGHT_LASTS_MS, type RemoteSight } from '../../../shared/remote/sight'
import type { OperationRequest } from '../operation-handler'

export type ReportingDevice = Pick<NonNullable<OperationRequest['device']>, 'caller' | 'recheck' | 'targets'>

interface Report {
  device: ReportingDevice
  sight: RemoteSight
  /** Seit wann dort dasselbe steht, und wann das Gerät es zuletzt sagte. */
  since: number
  heard: number
}

export function createPhoneViews(now: () => Date) {
  const reports = new Map<string, Report>()

  function report(device: ReportingDevice, sight: RemoteSight): void {
    const at = now().getTime()
    const { id } = device.caller
    const known = reports.get(id)
    // Eine Meldung von vorhin kam später an, etwa „offen“ nach dem Sperren des Handys.
    if (known && at - known.heard < SIGHT_LASTS_MS && sight.step <= known.sight.step) return
    const same = known?.sight.shown === sight.shown && known.sight.session === sight.session && isFresh(known, at)
    reports.set(id, { device, sight, since: same ? known.since : at, heard: at })
  }
  const isFresh = ({ heard }: Report, at: number): boolean => at - heard < SIGHT_LASTS_MS

  /** Was ein Agent dieser Umgebung davon erfährt: Sessions seines Projekts, von anderem nur, dass es etwas anderes ist. */
  async function subjectFor({ device, sight }: Report, environment: AbsolutePath): Promise<PhoneView['subject']> {
    const { targets } = device
    const { session } = sight
    if (session === undefined) return { kind: 'other-page' }
    if (targets.session(session) !== environment) return { kind: 'other-project' }
    if (targets.allowed && !(await targets.allowed('session', session))) return { kind: 'other-project' }
    const row = (await targets.sessions?.list())?.find(({ id }) => id === session)
    const sessionId = sessionIdFrom(targets.sessionId?.(session))
    // Verborgen, eben beendet oder nicht mehr gelistet: Dann wird keine geraten.
    if (!row || sessionId === undefined) return { kind: 'other-page' }
    return { kind: 'session', sessionId, title: viewTitle(row.title), status: row.status ?? 'unknown' }
  }

  async function phonesFor(environment: AbsolutePath): Promise<PhoneView[]> {
    const at = now().getTime()
    const views: PhoneView[] = []
    const shown = [...reports.values()].filter((one) => one.sight.shown && isFresh(one, at) && !one.device.recheck())
    for (const one of shown.toSorted((a, b) => b.since - a.since)) {
      const subject = await subjectFor(one, environment)
      if (one.device.recheck()) continue
      const { since, heard } = one
      views.push({
        place: 'phone',
        since: new Date(since).toISOString(),
        observedAt: new Date(heard).toISOString(),
        subject
      })
    }
    return views
  }
  return { report, phonesFor }
}

/** Was die Geräte zeigen, wie `createPhoneViews` es anlegt. */
export type PhoneViews = ReturnType<typeof createPhoneViews>
