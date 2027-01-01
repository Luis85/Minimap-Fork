/** Was die Erweiterung Pull Requests vom Kern nimmt und warum (`core-glieder-erlaubt.ts`). */
import type { Allowed } from './core-glieder-erlaubt'

export const PULL_REQUESTS: readonly Allowed[] = [
  {
    member: 'log',
    reason:
      'Benennt das Lesen der Akten in der Aufzeichnung (`during`, remote-control/538); `api.logger` nimmt nur Text.'
  },
  {
    member: 'watcher',
    reason: 'Aktenordner je Worktree (performance/18); `files.changed` lässt `.minimap` aus.'
  },
  {
    member: 'git',
    reason: 'Der Port `Git` für Branches, Worktrees und Merge (architecture/134); rohes Git schließt Q21 aus.'
  },
  {
    member: 'files',
    reason: 'Versionierte Datensätze unter `.minimap/pull-requests/` mit Schreibregeln; `api.files` liest nur Text.'
  },
  {
    member: 'prProfile',
    reason: 'Private Rangfolge und Favoriten (Port `PullRequestProfile`); die API v1 hat nur eigene Einstellungen.'
  },
  {
    member: 'chatWakes',
    reason:
      'Worauf Chats warten (remote-control/236): Nur dann fragt sie GitHub ohne offene Ansicht; Innenleben von Remote Control.'
  },
  {
    member: 'opener',
    reason:
      'Welche Projekte offen sind, auch ohne Fenster (remote-control/145): Am Server gibt es keine Seite, an der man es sähe.'
  },
  {
    member: 'workflows',
    reason: 'Läufe des Workflows je Ordner (Port `WorkflowProfile`); Innenleben des Workflows.'
  },
  { member: 'workContexts', reason: 'Arbeitsstände und ihre Zuordnung (M15); Innenleben des Kerns.' },
  {
    member: 'ports.pullRequestGit',
    reason: 'GitHub-Abgleich, Push und Merge über `gh` und Git; außerhalb der Gurte von Q6.'
  },
  {
    member: 'machine',
    reason: 'Kennung und Name dieses Rechners für seinen Anspruch auf einen Pull Request (workflows/85, ADR 0052).'
  },
  {
    member: 'ports.prPersonalGit',
    reason: 'Der persönliche Stand je Arbeitsbereich über Git und `gh` (native-pull-requests/20); außerhalb von Q6.'
  },
  {
    member: 'board',
    reason: 'Liest das Board für die Tickets eines Arbeitspakets (native-pull-requests/19); Innenleben des Workflows.'
  },
  {
    member: 'boardConfig',
    reason:
      'Die Board-Einstellung des Ordners für das Arbeitspaket (native-pull-requests/19); Innenleben des Workflows.'
  },
  {
    member: 'autopilot',
    reason: 'Weckt den Autopiloten nach einer Änderung am PR (`touch`); Innenleben des Workflows.'
  },
  { member: 'scopes', reason: 'Bereich je Verbindung (`scopeOf`): Ein Abruf bei der Plattform endet mit ihr.' },
  {
    member: 'capabilities',
    reason:
      'Die Plattform einer anderen Erweiterung (`pull-request-source`, ADR 0058); die API v1 liest keine Fähigkeiten.'
  },
  {
    member: 'settings',
    reason: 'Abstand der Abfragen mit `onSet` (workflows/86); `api.settings` meldet keine Änderung.'
  },
  { member: 'agentGate', reason: 'Das Tor für die Operationen des Fensters (git/14, E84); die API v1 hat keins.' },
  { member: 'registry', reason: 'Ordner einer Verbindung (`environmentOf`); die API v1 kennt keine Fenster.' }
]
