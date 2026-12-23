import type { WorkflowRight } from '../../workflows/effects'
import type { PAUSE_REASONS } from '../../contract/workflow-runs'
import type { PrWatchReason } from '../../pull-request-watch'

/** Was ein Lauf ohne Rückfrage darf, mit dem Ziel, wo es zählt. */
type RightText = (target: string) => string

/** Die Texte der Ansicht „Autopiloten“ (workflows/76). */
export interface AutopilotTexts {
  readonly title: string
  readonly own: string
  readonly setUp: string
  readonly setUpNamed: (name: string) => string
  readonly setUpTitle: string
  readonly templates: string
  readonly name: string
  readonly startsWith: string
  readonly workflow: string
  readonly choose: string
  readonly rights: string
  readonly doneWhen: string
  readonly proposedBy: (agent: string) => string
  readonly review: string
  readonly reviewNamed: (name: string) => string
  readonly discard: string
  /** Warum der offene Dialog einen Vorschlag nicht mehr einschaltet. */
  readonly proposal: Readonly<Record<'changed' | 'gone', string>>
  readonly on: string
  readonly off: string
  readonly enable: string
  readonly save: string
  readonly remove: string
  readonly parallel: string
  readonly cancel: string
  readonly tickets: string
  readonly states: Readonly<Record<'waiting' | 'running' | 'needs-you' | 'paused' | 'off', string>>
  readonly paused: Readonly<Record<(typeof PAUSE_REASONS)[number] | 'check', string>>
  readonly started: (when: string) => string
  readonly finished: (when: string) => string
  readonly stopped: (when: string) => string
  readonly missing: (fields: string) => string
  readonly nameTaken: string
  readonly nameInvalid: string
  readonly draftChanged: string
  readonly rightsChanged: string
  readonly loop: string
  readonly failed: string
  readonly agent: Readonly<Record<'read-only' | 'workspace' | 'full', string>>
  readonly does: Readonly<Record<Exclude<WorkflowRight, 'agent' | 'prompt'> | 'secret' | 'connection', RightText>>
  readonly github: {
    readonly refresh: string
    readonly now: string
    readonly at: (when: string) => string
    readonly reasons: Readonly<Record<PrWatchReason, string>>
  }
}

export const autopilots: AutopilotTexts = {
  title: 'Autopiloten',
  own: 'Eigener Workflow',
  setUp: 'Einrichten',
  setUpNamed: (name) => `${name} einrichten`,
  setUpTitle: 'Autopilot einrichten',
  templates: 'Vorlagen',
  name: 'Name',
  startsWith: 'Startet bei',
  workflow: 'Workflow',
  choose: 'Wählen',
  rights: 'Darf ohne Rückfrage',
  doneWhen: 'Fertig, wenn',
  proposedBy: (agent) => `Vorschlag von ${agent}`,
  review: 'Prüfen',
  reviewNamed: (name) => `${name} prüfen`,
  discard: 'Verwerfen',
  proposal: { changed: 'Der Vorschlag wurde geändert', gone: 'Der Vorschlag wurde zurückgezogen' },
  on: 'An',
  off: 'Aus',
  enable: 'Einschalten',
  save: 'Speichern',
  remove: 'Entfernen',
  parallel: 'Gleichzeitig',
  cancel: 'Abbrechen',
  tickets: 'Ticket-Autopilot',
  states: { waiting: 'wartet', running: 'läuft', 'needs-you': 'braucht dich', paused: 'ausgesetzt', off: 'aus' },
  paused: {
    version: 'neue Fassung',
    rights: 'andere Rechte',
    'event-inputs': 'Eingabe fehlt',
    'unwatched-path': 'Pfad nicht beobachtet',
    sensitive: 'vertraulicher Wert im Ereignis',
    loop: 'zu oft gestartet',
    backlog: 'zu viele Ereignisse',
    unattended: 'Agent startet nicht unbeaufsichtigt',
    unassigned: 'nicht mehr dir zugewiesen',
    missing: 'Fassung fehlt',
    provider: 'Anbieter nicht bereit',
    check: 'nicht startbar'
  },
  started: (when) => `gestartet ${when}`,
  finished: (when) => `${when} fertig`,
  stopped: (when) => `${when} beendet`,
  missing: (fields) => `Ohne Wert aus dem Ereignis: ${fields}`,
  nameTaken: 'Name schon vergeben',
  nameInvalid: 'Name nicht möglich',
  draftChanged: 'Der Entwurf enthält unveröffentlichte Änderungen',
  rightsChanged: 'Die Rechte haben sich geändert',
  loop: 'Der Workflow könnte sich selbst auslösen',
  failed: 'Nicht gespeichert',
  agent: {
    'read-only': 'Dateien und Verlauf lesen',
    workspace: 'Dateien im Arbeitsordner ändern',
    full: 'Dateien ändern und Befehle ausführen, ohne Grenze'
  },
  does: {
    command: (target) => `Befehl ausführen: ${target}`,
    script: (target) => `Skript ausführen: ${target}`,
    file: (target) => `Datei bearbeiten: ${target}`,
    ticket: (target) => `Ticket ändern: ${target}`,
    message: (target) => `Nachricht senden: ${target}`,
    workflow: (target) => `Workflow starten: ${target}`,
    http: (target) => `Daten senden: ${target}`,
    git: (target) => `Git: ${target}`,
    human: () => 'Dich um eine Entscheidung bitten',
    wait: (target) => `Warten auf ${target}`,
    secret: (target) => `Geheimnis verwenden: ${target}`,
    connection: (target) => `Verbinden mit ${target}`
  },
  github: {
    refresh: 'GitHub abgleichen',
    now: 'eben gelesen',
    at: (when) => `gelesen ${when}`,
    reasons: {
      offline: 'offline',
      'signed-out': 'nicht angemeldet',
      'rate-limit': 'Anfragegrenze erreicht',
      'no-repository': 'kein Repository',
      unavailable: 'nicht erreichbar'
    }
  }
}
