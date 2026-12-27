/**
 * Die Glieder von `core` für die interaktiven Antworten (`interactions`), Teil von `ALLOWED` in `core-glieder-erlaubt.ts`:
 * die längste Liste, darum in ihrer eigenen Datei.
 */
export const INTERACTIONS = [
  // Die Ports aus `InteractionPorts` (`interactions/parts.ts`), seit erweiterungen/63 mitgezählt.
  {
    member: 'ports.interactionGuests',
    reason: 'Browser-Host der Seiten mit eigener Policy (Ticket 03); die API v1 kennt keine Gäste.'
  },
  {
    member: 'ports.interactionPackages',
    reason:
      'Unveränderliche Stände und Entwürfe der Pakete in den App-Daten (Ticket 12); die API v1 schreibt keine Dateien der App.'
  },
  {
    member: 'ports.interactionSnapshots',
    reason: 'Eingefrorene Stände für die Kopie ins Studio (Ticket 20); die API v1 liest keine Dateien der App.'
  },
  {
    member: 'ports.interactionFileCopies',
    reason: 'Geprüfte Dateikopien je Gast in den App-Daten (Ticket 10); die API v1 schreibt keine Dateien der App.'
  },
  {
    member: 'ports.networkTransport',
    reason:
      'Transport der freigegebenen Netzaufrufe (Ticket 35), noch ohne Adapter; die API v1 vermittelt keine Netzaufrufe.'
  },
  {
    member: 'ports.interactionExportRenderer',
    reason: 'PDF und PNG eines Exports (Ticket 24); die API v1 rendert keine Seiten.'
  },
  {
    member: 'ports.interactionExportFiles',
    reason: 'Atomares Schreiben der Zieldatei eines Exports (Ticket 24); `api.files` liest nur Text.'
  },
  { member: 'platform', reason: 'Plattform der App für Pfade und Vergleich der Ordner; Innenleben des Kerns.' },
  {
    member: 'interactionProfile',
    reason:
      'Fragen, Wahl je Umgebung, Vorlagen, Komponenten und Verknüpfungen (Port `InteractionProfile`); die API v1 hat nur eigene Einstellungen.'
  },
  {
    member: 'studioProfile',
    reason: 'Zuordnung Prototyp zu Session des Studios (Port `StudioProfile`, Ticket 20); Innenleben des Studios.'
  },
  {
    member: 'appFiles',
    reason:
      'Ordner der vorbereiteten Pakete und der eingefrorenen Stände der Seiten; die API v1 schreibt keine Dateien der App.'
  },
  { member: 'log', reason: 'Protokoll der App mit Fehlerobjekt; `api.logger` nimmt nur Text.' },
  {
    member: 'registry',
    reason: 'Fenster und Ordner der Umgebungen für Läufe und Gäste; die API v1 kennt keine Fenster.'
  },
  {
    member: 'agentRuns',
    reason: 'Laufende eigene Agenten aus den Tokens der Agenten-API (agenten-zugriff/27); die API v1 kennt keine Läufe.'
  },
  {
    member: 'sessionServerFiles',
    reason:
      'Ob dieser Build den Server `minimap` für eigene Sessions startet (agenten-zugriff/27); Innenleben des Kerns.'
  },
  { member: 'scopes', reason: 'Bereich je Verbindung (`scopeOf`) für die Gäste eines Fensters.' },
  {
    member: 'settings',
    reason: 'Die Vorgabe `interactionsDefault` und der Skill mit `onSet`; `api.settings` meldet keine Änderung.'
  },
  {
    member: 'files',
    reason:
      'Übernahme in die Spezifikation, Kopie ins Studio und Teamvorlagen mit Schreibregeln; `api.files` liest nur Text.'
  },
  {
    member: 'contributions',
    reason:
      'Übergabe über die Inbox und Warten des Autopiloten (Ticket 21, Q94); Dienste einer anderen Kern-Erweiterung.'
  },
  { member: 'system', reason: 'Speicherdialog des Exports (Ticket 24); außerhalb der Gurte von Q6.' }
] as const satisfies readonly { readonly member: string; readonly reason: string }[]
