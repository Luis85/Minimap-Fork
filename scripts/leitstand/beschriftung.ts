/**
 * Jede Beschriftung des Leitstands an einer Stelle: Seite, PDF, Textausgabe und Warnungen. Was über ein Vorhaben selbst
 * gesagt wird, steht nie hier, sondern in seinen Laufdateien.
 */

/** Die Stufen eines Pakets in ihrer Reihenfolge. */
export const STAGES = ['geplant', 'im Bau', 'gebaut', 'geprüft', 'freigegeben', 'übertragen'] as const
export type Stage = (typeof STAGES)[number]

export type Status = 'Braucht dich' | 'Hakt' | 'Läuft'

/** `1 Ticket`, `2 Tickets`. */
const tickets = (n: number): string => `${n} ${n === 1 ? 'Ticket' : 'Tickets'}`

const PAGE = {
  documentTitle: (title: string) => `Leitstand ${title}`,
  search:
    'Leitstand eines großen Bauvorhabens: Kurzfassung mit Stand, Hindernissen und offenen Entscheidungen, Fortschritt je Meilenstein als Balken, Fragen mit Knöpfen zum Antworten und Schalter zum Steuern. Weiß, schwarz und ein gelbes Feld für das, was der Nutzer tun muss.',
  status: (status: Status): string => status,
  updated: (when: string) => `Stand ${when}`,
  savePdf: 'Als PDF laden',
  brief: 'Kurz gesagt',
  goal: 'Ziel:',
  where: 'Wo wir stehen',
  whereNone: 'Noch keine Angabe.',
  stuck: 'Wo es hakt',
  you: 'Wo du eingreifen musst',
  nowhere: 'Gerade nirgends.',
  whole: 'Das ganze Vorhaben',
  percent: (n: number) => `${n} %`,
  builtOf: (built: number, total: number) => `gebaut: ${built} von ${total} Tickets`,
  proven: 'Tickets belegt, warten auf deine Abnahme',
  delivered: 'Tickets im Hauptprojekt',
  usd: (usd: number) => `${usd} $`,
  costNote: 'Verbrauch zu Listenpreisen',
  track: (built: number, total: number, proven: number) => `${built} von ${total} Tickets gebaut, ${proven} belegt`,
  milestone: (built: number, total: number) => `${built} von ${total} Tickets`,
  milestoneStates: {
    delivered: 'im Hauptprojekt',
    proven: 'belegt',
    built: 'gebaut, wird geprüft',
    started: 'im Bau',
    later: 'kommt noch'
  },
  key: { proven: 'belegt', built: 'gebaut, noch in Prüfung', rest: 'kommt noch' },
  keyMore: 'Belegt heißt: Jedes Abnahmekriterium des Tickets hat einen Nachweis.',
  decisions: 'Deine Entscheidungen',
  noDecisions: 'Gerade wartet nichts auf dich.',
  recommendation: 'Empfehlung:',
  blocks: (what: string) => `Hält auf: ${what}`,
  accept: 'Empfehlung annehmen',
  other: 'Anders antworten',
  answer: 'Deine Antwort',
  sendAnswer: 'Antwort speichern',
  steer: 'Steuern',
  steerNote:
    'Gilt, sobald der Art-Director es gelesen hat. Bereit setzen, mergen und Zugriffe erteilen gehen nur im Chat oder in GitHub.',
  pace: {
    weiter: 'Weiter wie geplant',
    abschliessen: 'Begonnenes abschließen, nichts Neues',
    anhalten: 'Alles anhalten'
  },
  message: 'Nachricht an den Art-Director',
  messageHint: 'Nachricht an den Art-Director, etwa was zuerst kommen soll',
  sendMessage: 'Nachricht speichern',
  recent: 'Zuletzt geschafft',
  packages: 'Woran gerade gearbeitet wird',
  packagesMore: `Ein Paket durchläuft sechs Stufen: ${STAGES.join(', ')}.`,
  hold: (what: string) => `Hält: ${what}`,
  departments: 'Fachbereiche',
  warnings: 'Auffällig'
}
export type PageText = typeof PAGE

const PRINT_STATUS: Record<Status, string> = {
  'Braucht dich': 'Braucht eine Entscheidung',
  Hakt: 'Hakt',
  Läuft: 'Läuft'
}

export const TEXT = {
  page: PAGE,
  /** Das PDF hängt an einem Bericht: Es spricht niemanden mit „du“ an. */
  print: {
    ...PAGE,
    status: (status: Status) => PRINT_STATUS[status],
    you: 'Was zu entscheiden ist',
    nowhere: 'Gerade nichts.',
    proven: 'Tickets belegt, warten auf die Abnahme',
    decisions: 'Offene Entscheidungen',
    noDecisions: 'Gerade ist nichts zu entscheiden.'
  } satisfies PageText,
  pageNumber: { before: 'Seite ', between: ' von ' },
  /** Meldungen, die das Skript der Seite nach einem Klick zeigt; `{}` ist die Stelle für den Wert. */
  script: {
    saving: 'Speichert …',
    saved: 'Gespeichert {at}: {text}. ',
    arrived: 'Angekommen.',
    arrivedWith: 'Angekommen: {}',
    later:
      'Der Art-Director liest es beim nächsten Abgleich. Soll es sofort gelten, schreib im Chat „Leitstand lesen“.',
    notSaved: 'Hier nicht gespeichert. Schreib das im Chat: „{}“',
    accepted: 'Empfehlung angenommen'
  },
  text: {
    progress: (total: number, built: number, proven: number, delivered: number) =>
      `${built} von ${total} Tickets gebaut, ${proven} belegt, ${delivered} im Hauptprojekt`,
    waiting: 'Wartet auf dich',
    nothing: 'Nichts.',
    packages: (n: number, stages: string) => `${n} Pakete: ${stages}`,
    packageList: 'Pakete',
    noPackages: 'Noch keine.',
    noDepartments: 'Keine.'
  },
  releases: { product: 'Produkt', ux: 'UX', architecture: 'Architektur' },
  holds: {
    unowned: 'niemand',
    review: 'neuer Stand, Prüfung steht aus',
    refused: 'die Prüfung hält es auf',
    release: 'neuer Stand, Freigabe steht aus',
    notReleased: (who: string) => `ohne Freigabe: ${who}`
  },
  lead: 'Art-Director',
  problems: {
    empty: 'ohne Branch und ohne Stand',
    noFile: 'ohne Namen der Laufdatei',
    missing: (branch: string) => `keine Laufdatei auf ${branch}`,
    broken: (branch: string, why: string) => `Laufdatei auf ${branch} ist nicht lesbar. ${why}`
  },
  warnings: {
    silent: (hours: number) => `seit ${hours} Stunden kein neuer Stand`,
    summary: 'Die Kurzfassung ist älter als erlaubt oder fehlt',
    unowned: (id: string) => `Befund ${id} hat keinen zuständigen Fachbereich`,
    lost: (title: string, severity: string) => `Schwerer Befund ohne bekanntes Paket: ${title} (${severity})`,
    waiting: (n: number) => `${n} gebaute Pakete warten auf Prüfung: erst prüfen und beheben, dann neu beginnen`,
    behind: (n: number) => `${n} neue Commits in main fehlen im Stand`,
    progress: (key: string) => `Fortschritt „${key}“ passt zu keinem Meilenstein`,
    more: (n: number) => `und ${n} weitere kaputte Angaben`
  },
  answers: {
    accepted: (recommendation: string) => `Empfehlung angenommen: ${recommendation}`,
    entered: 'Eingetragen.',
    known: 'Schon eingetragen.',
    outdated: 'Die Frage lautet inzwischen anders, bitte noch einmal antworten.',
    gone: 'Diese Frage gibt es nicht mehr.',
    read: 'Gelesen.'
  },
  tickets
}
