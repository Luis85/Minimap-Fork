export const routines = {
  title: 'Routinen',
  create: 'Routine anlegen',
  empty: 'Noch keine Routinen in diesem Projekt.',
  name: 'Name',
  trigger: 'Start',
  time: 'Uhrzeit am Rechner',
  agent: 'Agent',
  defaultAgent: 'Ohne Agentenprofil',
  missing: 'Profil nicht verfügbar',
  prompt: 'Auftrag',
  input: 'Eingabe (optional)',
  run: 'Jetzt starten',
  log: 'Letzte zehn Läufe',
  pause: 'Pausieren',
  resume: 'Aktivieren',
  paused: 'Pausiert',
  confirm: 'Routine mit allen Ergebnissen entfernen?',
  edit: 'Bearbeiten',
  note: 'Der Rechner führt den Auftrag mit Claude aus, solange Minimap und das Projekt offen sind. Jeder Lauf beginnt ohne Verlauf, Dateien oder Werkzeuge. Automatische Starts können Kosten verursachen.',
  event: 'Der Auftrag erhält zusätzlich die Kennung des Features oder Epics bzw. den relativen Ticketpfad.',
  triggers: {
    manual: 'Manuell',
    daily: 'Täglich',
    'ticket.created': 'Ticket angelegt',
    'feature.completed': 'Feature abgeschlossen',
    'epic.completed': 'Epic abgeschlossen'
  },
  revision: 'Fassung',
  status: {
    storage: 'Ergebnis nicht gespeichert. Routine neu anlegen.',
    running: 'Läuft …',
    done: 'Erledigt',
    blocked: 'Konto, Eingabe oder Agent prüfen',
    failed: 'Fehlgeschlagen oder Antwort nicht verwendbar',
    interrupted: 'Unterbrochen'
  },
  problem: {
    unavailable: 'Projekt oder Verbindung nicht verfügbar.',
    conflict: 'Routine geändert oder noch aktiv. Bitte neu laden.',
    invalid: 'Sensible Angaben entfernen und erneut versuchen.',
    storage: 'Protokoll konnte nicht gelesen oder gespeichert werden.',
    limit: 'Pro Projekt sind bis zu 20 Routinen möglich.'
  }
}
