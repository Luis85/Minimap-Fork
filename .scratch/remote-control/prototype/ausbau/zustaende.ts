import type { EdgeCase } from '@clickdummy/kit'

export const states: Record<string, string> = {
  sessions: 'Sessions, alle Projekte',
  freigabe: 'Chat: Freigabe offen',
  chat: 'Chat: läuft',
  extern: 'Externes Terminal: nur lesen',
  'extern-frage': 'Externes Terminal: wartet auf Antwort',
  terminal: 'Terminal in Minimap',
  neu: 'Neue Session',
  fortsetzen: 'Externe Session in neuem Chat fortsetzen',
  prs: 'Pull Requests',
  pr: 'Pull Request: Übersicht',
  'pr-dateien': 'Pull Request: Änderungen',
  'pr-pruefungen': 'Pull Request: Prüfungen',
  'pr-diskussion': 'Pull Request: Diskussion',
  geraet: 'Gerät und Rechte'
}

export const edgeCases: Record<string, EdgeCase> = {
  breit: { label: 'Tablet oder Browser am Rechner (ohne Handyrahmen)' },
  leer: { label: 'Keine Sessions, keine Pull Requests' },
  'ohne-rechte': { label: 'Gerät ohne Zusatzrechte' },
  offline: { label: 'Verbindung verloren' }
}

export const hint =
  'Startet im Handyrahmen. Freigabe erteilen, in Chats schreiben und eine Session starten: Der Agent antwortet nach ' +
  'ein paar Sekunden. Externe Sessions sind nur lesbar und lassen sich in einem neuen Chat fortsetzen.'
