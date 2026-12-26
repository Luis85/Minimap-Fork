/**
 * Jede Beschriftung des Leitstands an einer Stelle: Seite, PDF, Textausgabe und Warnungen. Was über ein Vorhaben selbst
 * gesagt wird, steht nie hier, sondern in seinen Laufdateien.
 */

import { NOTHING } from './fragen-worte.ts'
import { number, usd } from './zahlen.ts'

/** Die Stufen eines Pakets in ihrer Reihenfolge. */
export const STAGES = ['geplant', 'im Bau', 'gebaut', 'geprüft', 'freigegeben', 'übertragen'] as const
export type Stage = (typeof STAGES)[number]

export type Status = 'Braucht dich' | 'Angehalten' | 'Hakt' | 'Läuft'

/** `1.448` */
const count = (n: number): string => number(n)
const noun = (n: number): string => (n === 1 ? 'Ticket' : 'Tickets')
/** `1 Ticket`, `2 Tickets`. */
const tickets = (n: number): string => `${count(n)} ${noun(n)}`
/** Mehr Namen in einer Meldung helfen niemandem. */
const MOST_NAMES = 5
const listed = (names: readonly string[]): string =>
  names.slice(0, MOST_NAMES).join(', ') + (names.length > MOST_NAMES ? ` und ${names.length - MOST_NAMES} weitere` : '')
const quoted = (titles: readonly string[]): string => listed(titles.map((title) => `„${title}“`))
const percent = (n: number): string => `${n} %`

/** Was eine Stufe heißt, für jemanden, der den Ablauf nicht kennt. */
const STAGE_MEANS: Record<Stage, string> = {
  geplant: '',
  'im Bau': '',
  gebaut: ' (fertig, aber noch ungeprüft)',
  geprüft: ' (kein schwerer Fehler offen)',
  freigegeben: ' (Produkt, Bedienung und Architektur haben zugestimmt)',
  übertragen: ' (im Pull Request angekommen)'
}

const PAGE = {
  documentTitle: (title: string) => `Leitstand ${title}`,
  search:
    'Leitstand eines großen Bauvorhabens: Kurzfassung mit Stand, Hindernissen und offenen Entscheidungen, Fortschritt je Pull Request in Zahlen, als Balken und als Tabelle je Meilenstein, Fragen mit Knöpfen zum Antworten und Schalter zum Steuern. Weiß, schwarz und ein gelbes Feld für das, was der Nutzer tun muss.',
  status: (status: Status): string => status,
  /** Steht neben dem Zustand, wenn das Tempo nicht „weiter“ ist und der Zustand es nicht schon sagt. */
  slowed: { weiter: '', abschliessen: 'nur Begonnenes wird fertig', anhalten: 'alles angehalten' },
  updated: (when: string) => `Stand ${when}`,
  /** Steht neben dem Stand, wenn die Sätze oben älter sind als erlaubt. */
  written: (when: string) => `Kurzfassung vom ${when}`,
  savePdf: 'Als PDF laden',
  brief: 'Kurz gesagt',
  goal: 'Ziel:',
  where: 'Wo wir stehen',
  whereNone: 'Noch keine Angabe.',
  stuck: 'Wo es hakt',
  you: 'Wo du eingreifen musst',
  nowhere: 'Gerade nirgends.',
  moreQuestions: (n: number) => (n === 1 ? 'und eine weitere Frage' : `und ${count(n)} weitere Fragen`),
  yourTickets: (n: number) => `${tickets(n)} ${n === 1 ? 'braucht' : 'brauchen'} dich`,
  yourTicketsNote: '; davon hängen Bautickets ab',
  acceptance: (n: number) => `${tickets(n)} ${n === 1 ? 'wartet' : 'warten'} auf deine Abnahme`,
  /** Im schmalen Fenster steht das gelbe Feld weit unten; diese Zeile führt gleich dorthin. */
  waiting: (questions: number, forUser: number) => {
    const parts = [
      ...(questions ? [questions === 1 ? '1 Frage' : `${count(questions)} Fragen`] : []),
      ...(forUser ? [tickets(forUser)] : [])
    ]
    return parts.length ? `Wartet auf dich: ${parts.join(' und ')}` : ''
  },
  whole: 'Das ganze Vorhaben',
  count,
  percent,
  total: (n: number) => `${noun(n)} insgesamt`,
  built: (share: string) => `gebaut, das sind ${share}`,
  proven: 'belegt, warten auf deine Abnahme',
  open: 'noch offen',
  delivered: 'in main',
  usd,
  costNote: 'Verbrauch zu Listenpreisen',
  /** Steht unter der Summe, sobald die Kosten gemessen sind. */
  costMeasured: (sessions: number) =>
    `aus ${sessions === 1 ? 'einer Sitzung' : `${count(sessions)} Sitzungen`}, keine Rechnung`,
  departmentCost: (sum: string) => `Verbrauch zu Listenpreisen: ${sum}`,
  quota: {
    title: 'Kontingent',
    how: 'So ist das gerechnet',
    appendix: 'Kontingent: so ist es gerechnet',
    used: 'verbraucht',
    least: 'kommt bis zum Zurücksetzen voraussichtlich dazu',
    most: 'kann noch dazukommen',
    rest: 'bleibt übrig',
    old: 'alter Stand',
    /** Der Balken in Worten, für den, der ihn nicht sieht. */
    track: (title: string, used: number, from?: number, to?: number) =>
      `${title}: ${percent(used)} verbraucht` +
      (from === undefined ? '' : `, beim Zurücksetzen voraussichtlich ${from === to ? '' : `${from} bis `}${to} %`)
  },
  track: (built: number, total: number, proven: number) =>
    `${count(built)} von ${tickets(total)} gebaut, ${count(proven)} belegt`,
  /** Die Zahlenfelder eines Strangs, mit einer kleinen Zeile darunter, wo eine nötig ist. */
  figures: {
    total: noun,
    built: 'gebaut',
    proven: 'davon belegt',
    inReview: (n: number) => `${count(n)} in Prüfung`,
    open: 'offen',
    ready: 'davon jetzt baubar',
    yours: (n: number) => `${noun(n)} für dich`,
    yoursNote: 'zusätzlich, geben Bautickets frei',
    criteria: 'Abnahmekriterien abgehakt',
    criteriaNote: 'erst nach grünem CI-Lauf'
  },
  outOf: (part: number, total: number) => `${count(part)} von ${count(total)}`,
  columns: {
    title: 'Meilenstein',
    total: 'Tickets',
    built: 'gebaut',
    proven: 'belegt',
    open: 'offen',
    share: 'Anteil gebaut',
    state: 'Zustand'
  },
  milestones: (strand: string) => `Meilensteine: ${strand}`,
  sum: 'Zusammen',
  areas: 'Tickets nach Bereich, gebaut von allen',
  milestoneStates: {
    delivered: 'in main',
    proven: 'belegt',
    built: 'gebaut, wird geprüft',
    started: 'im Bau',
    later: 'kommt noch'
  },
  architecture: {
    title: 'Architektur: Soll und Ist',
    target: 'Soll',
    actual: 'Ist',
    done: 'fertig',
    open: 'offen',
    built: 'gebaut',
    unchanged: 'bleibt',
    uncounted: 'noch nicht gezählt',
    some: (built: number, total: number) => `${count(built)} von ${count(total)}`,
    sum: (built: number, total: number) => `${count(built)} von ${tickets(total)} gebaut.`,
    key: 'Grün ist gebaut, grau ist offen: Jeder Kasten ist so weit grün, wie seine Tickets fertig sind. Tickets sind verschieden groß, die Fläche zeigt also nicht die Arbeit.',
    click: 'Ein Klick auf einen Kasten zeigt seine Tickets.'
  },
  key: { proven: 'belegt', built: 'gebaut, noch in Prüfung', rest: 'kommt noch' },
  keyMore: 'Belegt heißt: Jedes Abnahmekriterium des Tickets hat einen Nachweis.',
  decisions: 'Deine Entscheidungen',
  decisionsNote: '',
  noDecisions: 'Gerade ist keine Frage offen.',
  recommendation: 'Empfehlung:',
  blocks: (what: string) => (NOTHING.test(what) ? what.replace(NOTHING, 'Hält nichts auf') : `Hält auf: ${what}`),
  accept: 'Empfehlung annehmen',
  other: 'Anders antworten',
  answer: 'Deine Antwort',
  sendAnswer: 'Antwort speichern',
  steer: 'Steuern',
  steerNote:
    'Gilt, sobald der Delivery Manager es gelesen hat. Bereit setzen, mergen und Zugriffe erteilen gehen nur im Chat oder in GitHub.',
  pace: {
    weiter: 'Weiter wie geplant',
    abschliessen: 'Begonnenes abschließen, nichts Neues',
    anhalten: 'Alles anhalten'
  },
  message: 'Nachricht an den Delivery Manager',
  messageHint: 'Nachricht an den Delivery Manager, etwa was zuerst kommen soll',
  sendMessage: 'Nachricht speichern',
  recent: 'Zuletzt geschafft',
  cut: 'Stand zur Freigabe',
  cutCommit: (commit: string) => `Commit ${commit.slice(0, 9)}`,
  cutOpen: 'Commit noch offen',
  packages: 'Woran gerade gearbeitet wird',
  untitled: (id: string) => `Ohne Titel (${id})`,
  freePackages: (n: number, all: number) => {
    const more = n < all ? 'weitere ' : ''
    return n === 1 ? `1 ${more && 'weiteres '}Paket ohne Hindernis` : `${n} ${more}Pakete ohne Hindernis`
  },
  packagesMore: `Ein Paket durchläuft sechs Stufen: ${STAGES.map((stage) => stage + STAGE_MEANS[stage]).join(', ')}.`,
  hold: (what: string) => `Hält: ${what}`,
  departments: 'Fachbereiche',
  warnings: 'Auffällig',
  upkeep: (n: number) =>
    n === 1
      ? '1 Hinweis zu den Laufdateien, um den sich der Delivery Manager kümmert'
      : `${n} Hinweise zu den Laufdateien, um die sich der Delivery Manager kümmert`
}
export type PageText = typeof PAGE

const PRINT_STATUS: Record<Status, string> = {
  'Braucht dich': 'Braucht eine Entscheidung',
  Angehalten: 'Angehalten',
  Hakt: 'Hakt',
  Läuft: 'Läuft'
}

const SEVERITY_WORDS: Record<string, string> = { P0: 'sehr schwer', P1: 'schwer' }

export const TEXT = {
  page: PAGE,
  /** Das PDF hängt an einem Bericht: Es spricht niemanden mit „du“ an. */
  print: {
    ...PAGE,
    status: (status: Status) => PRINT_STATUS[status],
    you: 'Was zu entscheiden ist',
    yourTickets: (n: number) => `${tickets(n)} ${n === 1 ? 'braucht' : 'brauchen'} den Auftraggeber`,
    acceptance: (n: number) => `${tickets(n)} ${n === 1 ? 'wartet' : 'warten'} auf die Abnahme`,
    decisionsNote: 'Die Fragen richten sich an den Auftraggeber.',
    nowhere: 'Gerade nichts.',
    proven: 'belegt, warten auf die Abnahme',
    figures: { ...PAGE.figures, yours: (n: number) => `${noun(n)} für den Auftraggeber` },
    decisions: 'Offene Entscheidungen',
    noDecisions: 'Gerade ist nichts zu entscheiden.',
    unread: 'kein aktueller Stand'
  } satisfies PageText & { unread: string },
  pageNumber: { before: 'Seite ', between: ' von ' },
  /** Meldungen, die das Skript der Seite nach einem Klick zeigt; `{}` ist die Stelle für den Wert. */
  script: {
    saving: 'Speichert …',
    saved: 'Gespeichert {at}: {text}. ',
    arrived: 'Angekommen.',
    arrivedWith: 'Angekommen: {}',
    later:
      'Der Delivery Manager liest es beim nächsten Abgleich. Soll es sofort gelten, schreib im Chat „Leitstand lesen“.',
    notSaved: 'Hier nicht gespeichert. Schreib das im Chat: „{}“',
    accepted: 'Empfehlung angenommen',
    /** Im gelben Feld, sobald eine Antwort gespeichert ist. */
    answered: 'Beantwortet, wird beim nächsten Abgleich gelesen',
    change: 'Antwort ändern',
    empty: 'Erst etwas schreiben, dann speichern.'
  },
  text: {
    progress: (total: number, built: number, proven: number, delivered: number) =>
      `${count(built)} von ${tickets(total)} gebaut, ${count(proven)} belegt, ${count(delivered)} in main`,
    figures: (title: string, parts: readonly string[]) => `${title}: ${parts.join(', ')}`,
    ready: (n: number) => `${count(n)} jetzt baubar`,
    yours: (n: number) => `${count(n)} für dich`,
    criteria: (done: number, total: number) => `${count(done)} von ${count(total)} Kriterien abgehakt`,
    pace: (pace: string) => `Tempo: ${pace}`,
    waiting: 'Wartet auf dich',
    nothing: 'Nichts.',
    packages: (n: number, stages: string) => `${n} Pakete: ${stages}`,
    packageList: 'Pakete',
    noPackages: 'Noch keine.',
    noDepartments: 'Keine.'
  },
  /** Die Sätze mit Zahlen unter „Wo wir stehen“; geschrieben werden sie nie von Hand. */
  computed: {
    built: (built: number, total: number, share: number) =>
      built
        ? `${count(built)} von ${tickets(total)} ${built === 1 ? 'ist' : 'sind'} gebaut, das sind ${share}\u00A0%`
        : `Noch ist keines von ${tickets(total)} gebaut`,
    proven: (proven: number) => (proven ? `, ${count(proven)} davon belegt` : ', belegt ist noch keines'),
    milestones: (built: number, total: number) =>
      built
        ? `Fertig gebaut ${built === 1 ? 'ist' : 'sind'} ${count(built)} von ${count(total)} Meilensteinen.`
        : `Von ${count(total)} Meilensteinen ist noch keiner fertig gebaut.`,
    delivered: (delivered: number) =>
      delivered
        ? `In main ${delivered === 1 ? 'ist' : 'sind'} ${tickets(delivered)} angekommen.`
        : 'In main ist noch nichts angekommen.',
    severe: (all: number, worst: number) =>
      all === 1
        ? `1 ${worst ? 'sehr ' : ''}schwerer Befund ist offen.`
        : `${count(all)} schwere Befunde sind offen${worst ? `, davon ${count(worst)} sehr schwer` : ''}.`,
    unread: (titles: readonly string[]) =>
      `${titles.length === 1 ? 'Von einem Fachbereich' : `Von ${count(titles.length)} Fachbereichen`} fehlt der aktuelle Stand: ${titles.join(', ')}. Was dort hakt, ist hier nicht zu sehen.`,
    unrated: (n: number) =>
      n === 1
        ? 'Von einem offenen Befund ist die Schwere nicht zu lesen; er gilt als schwer.'
        : `Von ${count(n)} offenen Befunden ist die Schwere nicht zu lesen; sie gelten als schwer.`,
    hidden: (titles: readonly string[]) =>
      `Nicht jeder Befund ist ganz zu lesen (${titles.join(', ')}). Ob ein schwerer darunter ist, ist hier nicht zu sehen.`,
    byHand: (field: string, said: string) =>
      `Kurzfassung, ${field}: „${said}“ rechnet das Werkzeug selbst, von Hand veraltet es. Sag es ohne Zahl`
  },
  /** Was nur `pruefen` und `bauen` sagen, damit die Sätze für jeden verständlich bleiben. */
  upkeep: {
    address: (field: string, said: string) =>
      `${field}: „${said}“ spricht den Leser an, der Satz steht aber auch im Bericht. Sag es ohne Anrede`,
    noTitle: (id: string) =>
      `Paket ${id} hat keinen Titel, die Seite zeigt seine Kennung. Setzen mit: paket ${id} --titel "…"`,
    noShort: (id: string) => `Frage ${id} ist lang und hat keine Kurzform (short) für die Kurzfassung`,
    branchName: (milestone: string, said: string) =>
      `Stand zur Freigabe, ${milestone}: „${said}“ klingt nach einem Branch. Sag, was noch fehlt`
  },
  /** Was `zaehlen` und `pruefen` zum Schaubild sagen. */
  architecture: {
    name: 'Schaubild',
    counting: {
      done: (built: number, total: number) => `Schaubild: ${count(built)} von ${tickets(total)} gebaut.`,
      missing: 'in keinem Baustein',
      repeated: 'in mehreren Bausteinen, gezählt beim ersten',
      unknown: 'nennt kein Ticket des Vorhabens'
    },
    differs: (built: number, total: number, realBuilt: number, realTotal: number) =>
      `Das Schaubild zeigt ${count(built)} von ${count(total)} gebaut, der Fortschritt ${count(realBuilt)} von ${count(realTotal)}. Neu rechnen mit: zaehlen`
  },
  /** Was `kontingent` meldet. */
  quota: {
    read: (measurements: number, costs: number) =>
      `Gelesen: ${count(measurements)} ${measurements === 1 ? 'Messung' : 'Messungen'}, ${costs === 1 ? 'eine Sitzung' : `${count(costs)} Sitzungen`} mit Kosten.`,
    none: 'Nichts eingetragen: Keine Datei nennt eine Messung oder Kosten.',
    costs: (parts: readonly string[]) => `Kosten je Fachbereich: ${parts.join(', ')}.`,
    without: (titles: readonly string[]) =>
      `Noch ohne Kosten, die Summe ist darum zu klein: ${titles.join(', ')}. Dazu get_session ihrer Sitzung eintragen.`,
    unowned: (sessions: number, sum: string) =>
      `Ohne Fachbereich: ${sessions === 1 ? 'eine Sitzung' : `${count(sessions)} Sitzungen`} (${sum}). Nennen mit: fachbereich <id> --sitzung <adresse>, dann noch einmal kontingent mit derselben Datei.`,
    replaced: (sum: string) => `Von Hand geführte Kosten (${sum}) entfernt, es zählen die gemessenen.`,
    more: (file: string) =>
      `${file}: Es gibt ältere Ereignisse. Fehlt der Anfang des Zeitraums, hol sie mit before_id gleich first_id aus dieser Datei und trag sie dazu ein; eine Seite kann leer sein, dann weiterblättern.`,
    untimed: (n: number) =>
      `Zu ${n === 1 ? 'einem gebauten Ticket' : `${count(n)} gebauten Tickets`} fehlt die Merge-Zeit, sie zählen nicht zur Reichweite. Neu lesen mit: zaehlen`,
    noWeek: 'Die Grenze des Kontingents ist nicht geprüft: Zur Woche fehlt eine Messung',
    noCost: 'Die Grenze der Kosten ist nicht geprüft: Es sind keine Kosten eingetragen',
    costByHand: 'Von Hand geführte Kosten zählen nicht, es gelten die gemessenen'
  },
  releases: { product: 'Produkt', ux: 'UX', architecture: 'Architektur' },
  holds: {
    unowned: 'niemand',
    finding: (title: string, severity: string, owner: string) => `${title} (${severity || 'ohne Stufe'}, ${owner})`,
    printed: (title: string, severity: string, owner: string) =>
      `${title} (${SEVERITY_WORDS[severity] ?? 'Schwere noch unklar'}, zuständig: ${owner})`,
    review: 'neuer Stand, Prüfung steht aus',
    refused: 'die Prüfung hält es auf',
    refusedCut: 'die Prüfung hält den Teil auf, der übertragen werden soll',
    release: 'neuer Stand, Freigabe steht aus',
    notReleased: (who: string) => `ohne Freigabe: ${who}`
  },
  lead: 'Delivery Manager',
  /** Was `zaehlen` zu einem Strang sagt. */
  counting: {
    none: 'Kein Strang und kein Meilenstein nennt seine Tickets. Setzen mit: meilenstein <strang>/<nummer> --tickets kasse/04,kasse/05',
    strand: (title: string, parts: readonly string[]) => `Strang „${title}“: ${parts.join(', ')}.`,
    ready: 'jetzt baubar',
    yours: 'für den Nutzer',
    building: 'schon im Bau, darum nicht mitgezählt',
    held: 'Blocker erfüllt, wartet aber auf einen Pull Request oder den Nutzer',
    missing: (stand: string) => `nicht auf ${stand}`,
    ambiguous: 'Nummer mehrfach vergeben, nenne den Dateinamen (<bereich>/<nummer>-<titel>)',
    mergeByNumber: (ticket: string, id: string) => `${ticket} (ein Merge nennt nur ${id})`,
    packageByNumber: (ticket: string, id: string) => `${ticket} (ein Paket nennt nur ${id})`,
    onlyWritten: 'nur Text gemergt, darum nicht gebaut',
    outside: 'in keinem Meilenstein',
    repeated: 'Mehrfach genannt, lass jedes Ticket nur an einer Stelle stehen',
    shallow:
      'Der Klon ist flach, ihm fehlen ältere Commits: Gebaute Tickets blieben unerkannt. Erst git fetch --unshallow, dann noch einmal.',
    next: `Der Satz unter „jetzt baubar“ ist älter als diese Zahl. Neu setzen: strang <id> --metriken '{"next":"…"}'`,
    partial: 'nur ein Teil der Meilensteine nennt Tickets, darum ohne Zahlen zum ganzen Strang'
  },
  problems: {
    empty: 'ohne Branch und ohne Stand',
    noFile: 'ohne Namen der Laufdatei',
    /** Steht als Kennung da, darum ohne Satzzeichen. */
    noId: (at: number, department: string) => `Befund ${at} von ${department} ohne lesbare Kennung`,
    missing: (branch: string) => `keine Laufdatei auf ${branch}`,
    name: (name: string) =>
      `„${name}“ ist als Name in Git nicht erlaubt; Pfade gehen vom Projekt aus und trennen mit /`,
    broken: (branch: string, why: string) => `Laufdatei auf ${branch} ist nicht lesbar. ${why}`
  },
  warnings: {
    ahead: 'nennt als letzten Stand eine Uhrzeit in der Zukunft; ob noch jemand arbeitet, ist nicht zu sehen',
    summaryAhead: 'Die Kurzfassung nennt eine Uhrzeit in der Zukunft; wie alt sie ist, ist nicht zu sehen',
    silent: (hours: number) => `seit ${hours} Stunden kein neuer Stand`,
    summary: 'Die Kurzfassung ist älter als erlaubt oder fehlt',
    unowned: (id: string) => `Befund ${id} hat keinen zuständigen Fachbereich`,
    lost: (title: string, severity: string) => `Schwerer Befund ohne bekanntes Paket: ${title} (${severity})`,
    lostPrinted: (title: string) => `Schwerer Fehler offen: ${title}`,
    disputed: (id: string, named: readonly string[], packages: readonly string[]) =>
      `Befund ${id} steht mit verschiedenen Schweren in den Laufdateien: ${named.join(', ')}. ${
        packages.length > 1 ? `Er zählt je Paket für sich (${listed(packages)})` : `Es gilt ${named[0]}`
      }; meinen die Dateien Verschiedenes, braucht jeder Befund eine eigene Kennung`,
    several: (id: string, packages: readonly string[]) =>
      `Unter der Kennung ${id} stehen Befunde in mehreren Paketen: ${listed(packages)}. Jeder zählt für sich; gib jedem eine eigene Kennung`,
    titles: (id: string, titles: readonly string[]) =>
      `Befund ${id} heißt in den Laufdateien verschieden: ${quoted(titles)}. Er zählt als einer; meinen die Dateien Verschiedenes, braucht jeder Befund eine eigene Kennung`,
    /** Hängt hinter einem Widerspruch, wenn eine Datei den Befund schon geschlossen hat. */
    keptOpen: (titles: readonly string[]) =>
      `. Offen bleibt er trotz „erledigt“, weil ihn eine Laufdatei als ${quoted(titles)} noch nicht erledigt nennt`,
    left: (what: readonly string[]) =>
      `In lauf.json stehen unter diesem Fachbereich noch ${what.join(', ')}. Sie zählen nicht, weil er eine eigene Laufdatei hat: dorthin übertragen, dann hier herausnehmen`,
    unclosed: (id: string) =>
      `Befund ${id} ist in einer Laufdatei erledigt, in einer anderen nicht. Er gilt als offen, bis ihn alle erledigt nennen`,
    unfixed: (ids: readonly string[]) =>
      `Erledigt, aber ohne den Commit der Behebung (commit): ${ids.join(', ')}. Ob ein Schnitt sie enthält, ist so nicht zu sehen; das Review trägt ihn ein`,
    overruled: (id: string, field: string, held: string, free: string) =>
      `Paket ${id}: Eine Laufdatei hält ${held}, eine spätere sagt „frei“ für ${free} (${field}). Es gilt „frei“; stimmt das, nimmt das Review sein „hält“ heraus`,
    unrated: (id: string) => `Befund ${id} hat keine Stufe und hält sein Paket auf, bis er eine hat`,
    inMain: (id: string) =>
      `Befund ${id}: „schon in main“ (inMain) zählt nicht. Jede Datei, die ihn mit einer Stufe nennt, braucht dasselbe Ticket; ohne Stufe wirkt die Angabe nicht`,
    severity: (id: string, severity: string) => `Befund ${id} hat eine unbekannte Stufe: ${severity}`,
    state: (id: string, state: string, known: string) =>
      `Befund ${id} hat einen unbekannten Zustand: ${state}. Er gilt als offen; möglich: ${known}`,
    clash: (id: string) => `Die Kennung ${id} steht für verschiedene Fragen; jede offene ist zu sehen`,
    borrowed: (id: string, from: string) =>
      `Die Frage „${id}“ gilt nur als beantwortet, weil ${from} eine Antwort auf den früheren Wortlaut hat. Passt sie, trag sie ein (frage ${id} --antwort "…"), sonst nimm den Wortlaut heraus (frage ${id} --wortlaut "")`,
    borrowedPrinted: (text: string) =>
      `Als entschieden geführt, die Antwort galt aber einem früheren Wortlaut: ${text}`,
    misnamed: (field: string, meant: string) =>
      `${field}: Dieses Feld gibt es nicht, sein Inhalt zählt nicht. Gemeint ist wohl „${meant}“`,
    relay: (id: string, to: string) => `Die Antwort auf „${id}“ fehlt noch in der Laufdatei von ${to}: weitergeben`,
    waiting: (n: number) => `${n} gebaute Pakete warten auf Prüfung: erst prüfen und beheben, dann neu beginnen`,
    waitingPrinted: (n: number) => `${n} gebaute Pakete warten auf Prüfung`,
    behind: (n: number, strand?: string) =>
      `${n} neue Commits in main fehlen ${strand ? `im Stand von ${strand}` : 'im Stand'}`,
    behindPrinted: (n: number, strand?: string) =>
      (strand ? `${strand}: ` : '') +
      (n === 1
        ? 'Eine neue Änderung aus dem Hauptprojekt ist noch nicht übernommen'
        : `${count(n)} neue Änderungen aus dem Hauptprojekt sind noch nicht übernommen`),
    unknownBranch: (stand: string, main: string) =>
      `Ob dem Stand Commits aus main fehlen, ist unbekannt: Git kennt ${stand} oder ${main} hier nicht`,
    shallow:
      'Was dem Stand aus main fehlt, ist unbekannt: Der Klon ist flach, ihm fehlen ältere Commits. Erst git fetch --unshallow',
    progress: (key: string) => `Fortschritt „${key}“ passt zu keinem Meilenstein`,
    moreStuck: (n: number) => (n === 1 ? 'und ein weiterer schwerer Befund' : `und ${n} weitere schwere Befunde`),
    more: (n: number) => `und ${n} weitere kaputte Angaben`
  },
  answers: {
    accepted: (recommendation: string) => `Empfehlung angenommen: ${recommendation}`,
    entered: 'Eingetragen.',
    known: 'Schon eingetragen.',
    outdated: 'Die Frage lautet inzwischen anders, bitte noch einmal antworten.',
    gone: 'Diese Frage gibt es nicht mehr.',
    superseded: 'Überholt, es gilt die spätere Antwort.',
    read: 'Gelesen.',
    kept: (answer: string) => `Nicht eingetragen, es gilt schon: ${answer}`,
    conflict: (id: string, held: string) =>
      `Widerspruch: Eingetragen ist „${held}“. Soll die neue gelten: frage ${id} --antwort "…"`,
    relay: (id: string, to: string) => `An ${to} weitergeben: Antwort „${id}“`
  }
}
