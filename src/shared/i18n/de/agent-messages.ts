import type { JobAction } from '../../agent-inbox/jobs'
import type { AgentFault } from '../../contract/minimap-agents'
import { callRefusals } from './call-refusals'

/**
 * Texte, die die Domäne der Inbox im Hauptprozess in Nachrichten an Agenten schreibt (Kern, ADR 0020: stdio-Weg ohne
 * App). Sie gehören dem Kern und nicht dem Katalog der Inbox, damit `src/main/agent-inbox/**` ohne die Erweiterung
 * übersetzt (erweiterungen/41).
 */
export const agentMessages = {
  permissionQuestion: 'Freigabe nötig. Erlaube den benötigten Zugriff in Claude Code und versuche es erneut.',
  handoffHeadings: {
    goal: 'Ziel',
    source: 'Quelle',
    decisions: 'Entscheidungen',
    context: 'Kontext und getroffene Entscheidungen',
    artifacts: 'Geänderte Artefakte',
    questions: 'Offene Fragen',
    nextStep: 'Nächster Schritt'
  },
  jobOutcome: {
    resolve: 'Ende bestätigt',
    complete: 'Erledigt',
    decline: 'Abgelehnt',
    block: 'Blockiert',
    ask: 'Rückfrage',
    reassign: 'Weitergegeben'
  } satisfies Record<JobAction['kind'], string>,
  /** Was der mitgelieferte Agent ohne Modell schreibt, und warum ein Gedanke scheiterte (agents-actors-and-personas/71). */
  shipped: {
    replies: {
      viewAndOffer: (view: string) => `${view}\n\nBig-Brain verbinden: Einstellungen › Anbieter.`,
      offer: 'Big-Brain verbinden: Einstellungen › Anbieter.',
      thoughtFailed: (reason: string) => `Kein Ergebnis: ${reason}.`
    },
    /** Beim Beenden der App, neben laufenden Sessions. */
    closing: (count: number) =>
      count === 1 ? '1 Gedanke eines Agenten wird beendet.' : `${count} Gedanken von Agenten werden beendet.`,
    faults: {
      ...callRefusals,
      'signed-out': 'Abgemeldet',
      offline: 'Offline',
      'rate-limited': 'Limit erreicht',
      'session-not-found': 'Session nicht gefunden',
      'session-busy': 'Session belegt',
      'permission-required': 'Freigabe nötig',
      'invalid-result': 'Ungültiges Ergebnis',
      'invalid-input': 'Ungültige Eingabe',
      'model-missing': 'Modell fehlt',
      'model-without-tools': 'Modell ohne Werkzeuge',
      timeout: 'Zeitgrenze erreicht',
      canceled: 'Abgebrochen',
      failed: 'Turn gescheitert',
      unclear: 'Ausgang unklar',
      interrupted: 'Durch Neustart unterbrochen',
      'chat-archived': 'Chat archiviert',
      'chat-missing': 'Chat fehlt',
      'answer-unconfirmed': 'Nicht bestätigt'
    } satisfies Record<AgentFault, string>
  }
}
