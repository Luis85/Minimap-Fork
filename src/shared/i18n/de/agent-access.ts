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
    pending: (count: number) =>
      count === 1
        ? '1 Eintrag lässt sich noch nicht in das Journal schreiben.'
        : `${count} Einträge lassen sich noch nicht in das Journal schreiben.`,
    /** Nach „Ältere anzeigen“, für den Vorleser. */
    loaded: (count: number) => (count === 1 ? '1 älterer Eintrag geladen' : `${count} ältere Einträge geladen`),
    /** Was geschah, je Art eines Eintrags; betrifft er jemanden, steht dessen Name davor. */
    did: {
      began: 'Journal begonnen',
      resumed: 'Abgleich nach einer neueren Fassung von Minimap',
      granted: (level: string) => `„${level}“ erteilt`,
      raised: (level: string, before: string) => `von „${before}“ auf „${level}“ gehoben`,
      lowered: (level: string, before: string) => `von „${before}“ auf „${level}“ gesenkt`,
      ended: (level: string) => `„${level}“ beendet`,
      blocked: 'auf „Aus“ gestellt',
      unblocked: '„Aus“ aufgehoben',
      declined: (level: string) => `Anfrage nach „${level}“ abgelehnt`,
      'agent-activated': (level: string) => `mit „${level}“ aktiviert`,
      'agent-deactivated': 'Aktivierung widerrufen',
      'token-created': 'Client-Token angelegt',
      'token-revoked': 'Client-Token widerrufen',
      'device-paired': 'gekoppelt',
      'device-removed': 'entfernt',
      'device-right-granted': (right: string) => `Recht „${right}“ erteilt`,
      'device-right-withdrawn': (right: string) => `Recht „${right}“ entzogen`,
      'certificate-confirmed': 'im Fenster bestätigt',
      'certificate-renewed': 'von Minimap erneuert'
    },
    /** Ein gekoppeltes Gerät von Remote Control, mit dem Anfang seiner Kennung wie in dessen Dialog. */
    device: (id: string) => `Gerät ${id}`,
    /** Das Zertifikat von Remote Control, mit dem Anfang seines Fingerabdrucks. */
    certificate: (fingerprint: string) => `Zertifikat ${fingerprint}`,
    deviceRights: { control: 'Freigaben und Terminaleingaben', start: 'Sessions starten' },
    /** Der Weg `not-saved`: was in der Datei der Einstellungen steht, gleich was gerade gilt. */
    inFile: {
      still: (level: string) => `„${level}“ steht noch in den Einstellungen`,
      not: (level: string) => `„${level}“ steht nicht in den Einstellungen`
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
      unexplained: 'beim Start so vorgefunden, Weg unbekannt',
      'before-journal': 'vor dem Journal erteilt',
      'not-saved': 'Änderung nicht gespeichert',
      'settings-lost': 'Einstellungen waren nicht lesbar',
      'after-newer': 'vorgefunden, eine neuere Fassung schrieb das Journal'
    }
  }
}
