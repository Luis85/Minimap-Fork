/**
 * Der Zugriff der Agenten-API im Fenster (agenten-zugriff/17, Clickdummy 04): die leise Anfrage, das Wort in der
 * Statusleiste, die Liste mit „Beenden“ und der Abschnitt *Zugriff* der Gruppe „MCP-Server“.
 */
export const agentAccess = {
  /** Die Stufen (GLOSSARY: Zugriff). */
  levels: { view: 'Ansicht', see: 'Sehen', control: 'Steuern' },
  /** Was ein Aufrufer gerade tut, als Wort in Statusleiste und Liste. */
  doing: {
    view: (name: string) => `${name} liest mit`,
    see: (name: string) => `${name} sieht mit`,
    control: (name: string) => `${name} steuert`
  },
  /** Mehr Zugriffe, als die Statusleiste nennt. */
  more: (count: number) => `+${count}`,
  /** Offene Anfragen in der Statusleiste. */
  asking: (name: string) => `${name} fragt an`,
  askingMany: (count: number) => `${count} Anfragen`,
  request: {
    title: 'Zugriff erteilen',
    caller: 'Aufrufer',
    folder: 'Ordner',
    requested: 'Angefragt',
    level: 'Stufe',
    term: 'Frist',
    grant: 'Erteilen',
    decline: 'Ablehnen',
    ofCount: (index: number, count: number) => `${index} von ${count}`
  },
  /** Der Vorschlag einer Aktion, wenn der Nutzer gerade arbeitet (agenten-zugriff/10, E5). */
  suggestion: {
    wants: (name: string, target: string) => `${name} möchte öffnen: ${target}`,
    ticket: 'Ticket',
    open: 'Öffnen',
    dismiss: 'Verwerfen'
  },
  terms: { '15m': '15 Min.', '1h': '1 Std.', app: 'Bis zum Beenden' },
  /** Restzeit eines Zugriffs. */
  left: (minutes: number) => (minutes >= 60 ? `noch ${Math.round(minutes / 60)} Std.` : `noch ${minutes} Min.`),
  untilQuit: 'bis zum Beenden',
  preGranted: 'vorab erteilt',
  /** Das Journal der Erteilungen lässt sich nicht schreiben (agenten-zugriff/45); dann gilt keine neue Stufe. */
  notRecorded: 'Nicht erteilt: Das Journal der Erteilungen lässt sich nicht schreiben.',
  /** `settings.json` lässt sich nicht schreiben; eine vorab erteilte Stufe gälte nach dem Neustart nicht mehr. */
  notSaved: 'Nicht erteilt: Die Einstellungen lassen sich nicht speichern.',
  list: {
    title: 'Zugriff',
    end: 'Beenden',
    endAll: 'Alle beenden',
    none: 'Kein Zugriff',
    settings: 'Einstellungen'
  },
  settings: {
    section: 'Zugriff',
    active: 'Aktiv',
    pregrant: 'Vorab erteilt',
    agents: 'Minimap-Agenten',
    clients: 'Clients',
    off: 'Aus',
    none: 'Keine Agenten oder Clients'
  },
  /** Der Abschnitt *Journal* (agenten-zugriff/45, GLOSSARY: Journal der Erteilungen). */
  journal: {
    section: 'Journal',
    loading: 'Journal wird gelesen',
    none: 'Noch keine Einträge',
    older: 'Ältere anzeigen',
    unreadable: 'Das Journal der Erteilungen lässt sich nicht lesen.',
    damaged: (count: number) => (count === 1 ? '1 Zeile ist nicht lesbar.' : `${count} Zeilen sind nicht lesbar.`),
    newer: 'Eine neuere Fassung von Minimap hat hier geschrieben; ihre Einträge fehlen.',
    /** Was geschah, je Art eines Eintrags. */
    did: {
      began: 'Journal begonnen',
      resumed: 'Abgleich nach einer neueren Fassung von Minimap',
      granted: (name: string, level: string) => `${name}: „${level}“ erteilt`,
      raised: (name: string, level: string, before: string) => `${name}: von „${before}“ auf „${level}“ gehoben`,
      lowered: (name: string, level: string, before: string) => `${name}: von „${before}“ auf „${level}“ gesenkt`,
      ended: (name: string, level: string) => `${name}: „${level}“ beendet`,
      blocked: (name: string) => `${name}: auf „Aus“ gestellt`,
      unblocked: (name: string) => `${name}: „Aus“ aufgehoben`,
      declined: (name: string, level: string) => `${name}: Anfrage nach „${level}“ abgelehnt`,
      'token-created': (name: string) => `${name}: Client-Token angelegt`,
      'token-revoked': (name: string) => `${name}: Client-Token widerrufen`
    },
    /** Auf welchem Weg (`GRANT_WAYS`). */
    ways: {
      'window-card': 'Anfrage im Fenster',
      'window-list': 'im Fenster',
      settings: 'Einstellungen',
      'cli-create': 'Terminal, minimap token create',
      'cli-grant': 'Terminal, minimap token grant',
      'cli-revoke': 'Terminal, minimap token revoke',
      'window-token': 'Client-Tokens im Fenster',
      terminal: 'Rückfrage im Terminal',
      expired: 'Frist abgelaufen',
      'core-ended': 'Minimap beendet',
      'token-revoked': 'Client-Token widerrufen',
      outside: 'außerhalb von Minimap geändert',
      'before-journal': 'galt schon vor dem Journal',
      'not-saved': 'Änderung nicht gespeichert',
      'settings-lost': 'Einstellungen waren nicht lesbar',
      'after-newer': 'vorgefunden, eine neuere Fassung schrieb das Journal'
    }
  }
}
