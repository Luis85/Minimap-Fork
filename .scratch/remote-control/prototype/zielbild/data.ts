/** Die Beispieldaten des Clickdummys und ihre Formen. Alles erfunden; die Projekte folgen den Beispielen der Entwürfe. */

import { design, type Delivery, type TicketSource } from './studio-model'
import { packaged } from './edition-file'

/** Dieselbe Auswahl für eine neue Session am PR, den Einstieg und C4. */
export const providerFor = (model: string) => (model === 'GPT' ? 'Codex' : model === 'Lokal' ? 'Ollama' : 'Claude')

/** Die vier Status einer Session, wie GLOSSARY.md sie nennt. */
export type Status = 'needs-you' | 'running' | 'ready' | 'ended'

/** Die ausgewählte Aussage gehört zu einer bestimmten Quelle und bei einer Prüfung zur bestätigten Fassung. */
export interface ProjectFact {
  key: 'idea' | 'goal' | 'observation' | 'outcome' | 'decision'
  label: string
  text: string
  source: string
  revision?: number
}

/** Gemeinsame Vorschau. Die Nachricht bleibt vollständig und ein Emoji gehört als Ganzes zum Titel. */
const characters = new Intl.Segmenter('de', { granularity: 'grapheme' })
export function titleFrom(text: string, limit = 42) {
  const title = text.trim().replace(/\s+/g, ' ')
  if (title.length <= limit) return title
  const prefix: string[] = []
  for (const { segment } of characters.segment(title)) {
    if (prefix.length === limit) {
      const space = prefix.lastIndexOf(' ', limit - 2)
      const end = space >= limit / 2 ? space : limit - 2
      return prefix.slice(0, end).join('').trimEnd() + ' …'
    }
    prefix.push(segment)
  }
  return title
}

export interface Message {
  from: 'me' | 'agent' | 'tool'
  text: string
  evidence?: 'idea'
  report?: { title: string; text: string }
  approval?: 'once' | 'session' | 'all' | 'no'
  prompt?: boolean
  response?: 'question'
  /** Bei „tool“: was darunter aufklappt. */
  detail?: string
  transfer?: { pull: string; entries: ProjectFact[] }
  /** Noch nicht bestätigt, weil die Verbindung fehlt. */
  pending?: boolean | undefined
}

export interface Request {
  kind: 'question' | 'approval'
  text: string
  options?: string[]
  command?: string
}

/** null bedeutet „nicht gemessen“. Auch 0 ist ein Messwert. */
export interface ContextReading {
  context: number | null
  estimated?: boolean
  lastKnown?: boolean
}

export interface Chat extends ContextReading {
  id: string
  project: string
  title: string
  /** Der Kerngedanke auf dem Zettel. */
  gist: string
  status: Status
  provider: string
  age: string
  archived?: boolean
  createdByAgent?: boolean
  worktree?: string | undefined
  access?: string
  effort?: string
  agentName?: string | undefined
  watcher?: string | undefined
  wake?: boolean
  activity?:
    | undefined
    | {
        commands: number
        reads: number
        changes: number
        other: number
        failed: number
        denied: number
        approvals: number
        summaries: number
        wakes: number
      }
  usage?: undefined | { fresh: number; cached: number; stored: number; output: number }
  subscriptions?: string[]
  favorite?: boolean | undefined
  group?: string | undefined
  /** Woraus er entstand: Kennung eines Chats oder Pull Requests. */
  parent?: string | undefined
  /** Weitere Gespräche, deren Auswahl zu dieser Idee geführt hat. Der direkte Ursprung bleibt parent. */
  references?: string[] | undefined
  /** Der Pull Request, an dem er arbeitet. */
  pull?: string | undefined
  messages: Message[]
  request?: Request | undefined
  /** Liest das Handy nur: Er läuft in einem anderen Programm. */
  readOnly?: boolean
  changedFiles?: string[] | undefined
  /** Ein Terminal statt eines Gesprächs. */
  terminal?: string[]
  terminalInput?: 'j' | 'n' | ''
  idea?: boolean | undefined
  model: string
  queued?: string[] | undefined
}

export type PullPhase = 'needs-you' | 'autopilot' | 'review' | 'open' | 'done'

/** Der letzte Vorgang an einem Pull Request, mit Zeit für die Reihenfolge innerhalb der Gruppe. */
export function activity(text: string, minutesAgo = 0) {
  return { text, at: Date.now() - minutesAgo * 60_000 }
}

export interface Pull {
  studio?: Delivery
  /** Ohne gemeinsame Zuordnung bildet der Pull Request einen eigenen Arbeitsstand. */
  workItem?: { id: string; title: string }
  activity: ReturnType<typeof activity>
  id: string
  number?: number
  project: string
  title: string
  gist: string
  phase: PullPhase
  /** Abschluss am Rechner. Der lokale Stand „abgeschlossen“ allein belegt keinen Merge. */
  outcome?: 'merged' | 'closed'
  branch: string
  base: string
  parent?: string | undefined
  tickets: string[]
  checks: 'green' | 'red' | 'running' | 'none'
  blocker?: string | undefined
  body: string
  question?: string | undefined
  decision?: { question: string; answer: string }
  /** Steht noch in der Planung. */
  planned?: boolean
}

export interface Ticket {
  /** Der Auftrag bleibt an genau die abgenommene Fassung gebunden. */
  source?: TicketSource
  id: string
  title: string
  state: 'open' | 'building' | 'review' | 'done'
  criteria: { text: string; met: boolean }[]
  blocker?: string | undefined
}

export interface Feature {
  id: string
  title: string
  epic?: string
  goal: string
  tickets: string[]
}

export interface Letter {
  id?: string
  from: string
  text: string
  /** Wie weit die Nachricht reicht (#388). */
  reach?: 'local' | 'pending' | 'published'
  fromGit?: boolean
}

export interface Thread {
  project: string
  id: string
  title: string
  agent: string
  needsYou: boolean
  options?: string[]
  choice?: string | undefined
  order?: { text: string; state: 'waiting' | 'running' | 'stopped' } | undefined
  decisionId?: string
  letters: Letter[]
}

export interface Agent {
  id: string
  name: string
  task: string
  approved: boolean
  abilities: string[]
}

export interface Watcher {
  activation?: number
  project: string
  id: string
  event: string
  agent: string
  prompt: string
  state: 'active' | 'paused' | 'blocked'
  last?: { at: string; chat?: string; reason?: string } | undefined
}

export const events = [
  {
    id: 'ticket.created',
    title: 'Ticket erstellt',
    detail: 'Ein neues Ticket steht im Projekt.',
    question: 'Soll ich fehlende Angaben im Ticket sammeln?'
  },
  {
    id: 'ticket.moved',
    title: 'Ticket verschoben',
    detail: 'Ein Ticket wechselt die Spalte.',
    question: 'Soll ich die nächsten Schritte für diese Spalte prüfen?'
  },
  {
    id: 'pull.checks-failed',
    title: 'Prüfungen fehlgeschlagen',
    detail: 'Die CI eines Pull Requests ist rot.',
    question: 'Soll ich die fehlgeschlagenen Prüfungen untersuchen?'
  },
  {
    id: 'pull.opened',
    title: 'Pull Request geöffnet',
    detail: 'Ein Entwurf oder fertiger Pull Request entsteht.',
    question: 'Soll ich zuerst die Änderungen im PR prüfen?'
  },
  {
    id: 'file.changed',
    title: 'Datei geändert',
    detail: 'Eine Datei des Projekts ändert sich.',
    locked: 'Quelle ohne sicheren Schutz vor Schleifen'
  }
]

/** 248. Derselbe Baum mit neun Bereichen und je zehn Prüfungen. Je ein Zweig wurde bereits zurückgeholt. */
export function archiveBranches(root: Chat): Chat[] {
  const sections = ['Angebot', 'Ablauf', 'Kontakt', 'Einstieg', 'Navigation', 'Suche', 'Bilder', 'Preise', 'Hilfe']
  const checks = ['Reihenfolge', 'Kontrast', 'Abstände', 'Sprache', 'Ladezeit', 'Fokus', 'Links', 'Vorlesen', 'Zoom', 'Handy']
  let sequence = 0
  function branch(parent: string, title: string, gist: string, archived: boolean): Chat {
    return {
      id: 'website-' + ++sequence,
      parent,
      title,
      gist,
      archived,
      project: root.project,
      provider: root.provider,
      model: root.model,
      status: 'ready',
      age: root.age,
      context: null,
      messages: [
        { from: 'me', text: gist },
        { from: 'agent', text: 'Ich habe die Stelle im Entwurf markiert.' }
      ]
    }
  }
  return sections.flatMap((section, i) => {
    const archived = i < 8
    const part = branch(root.id, section, 'Was brauchen wir im Bereich „' + section + '“?', archived)
    return [
      part,
      ...checks.map((check, k) =>
        branch(part.id, section + ' · ' + check, 'Prüfe „' + check + '“ im Bereich „' + section + '“.', archived && k < 9)
      )
    ]
  })
}

export function sample() {
  const search = { id: 'product-search', title: 'Produktsuche' }
  return {
    projects: [
      { id: 'shop', name: 'Shop', open: true },
      { id: 'website', name: 'Website', open: true },
      { id: 'minimap', name: 'Minimap', open: true },
      { id: 'archiv', name: 'Archiv', open: false },
      { id: 'alt', name: 'Kasse 2024', open: false }
    ],
    chats: [
      {
        id: 'idee-386',
        project: 'minimap',
        title: 'Remote Control entwerfen',
        gist: 'Die Gespräche im Projekt bilden eine Karte.',
        status: 'ready',
        provider: 'Claude',
        model: 'Opus',
        age: 'gestern',
        context: null,
        messages: [
          { from: 'me', text: 'Ich will am Handy sehen, wie aus einem Gespräch ein fertiger PR wird.' },
          { from: 'agent', text: 'Im Backlog liegt der Entwurf #386. Dort können wir die nächsten Seiten prüfen.' }
        ]
      },
      {
        id: 'suche',
        project: 'shop',
        title: 'Suche verbessern',
        worktree: 'suche-verbessern',
        changedFiles: ['suche/begriffe.ts', 'suche/begriffe.test.ts'],
        activity: { commands: 3, reads: 8, changes: 2, other: 1, failed: 1, denied: 0, approvals: 2, summaries: 1, wakes: 1 },
        subscriptions: ['Prüfungen von #41 abgeschlossen'],
        usage: { fresh: 845, cached: 28540, stored: 1420, output: 1120 },
        gist: 'Kunden finden Artikel nicht, wenn sie sich vertippen',
        references: ['ton'],
        status: 'ready',
        provider: 'Claude',
        age: '12 Min.',
        favorite: true,
        model: 'Opus',
        context: 38,
        messages: [
          { from: 'me', text: 'Viele Suchen enden ohne Treffer. Woran liegt das?' },
          { from: 'tool', text: 'Protokoll der Suche gelesen', detail: 'logs/suche.log, 214 Zeilen' },
          {
            from: 'agent',
            report: {
              title: 'Suchen ohne Treffer',
              text: 'Von 214 Anfragen blieben 46 ohne Treffer. Bei 21 davon reicht die Korrektur eines Buchstabens. Ein Vergleich mit ähnlichen Begriffen könnte helfen.'
            },
            text: 'Knapp die Hälfte enthält einen Tippfehler, zum Beispiel „Trinkflache“. Die Suche vergleicht nur ganze Wörter. Ein Index mit unscharfem Vergleich löst das, ohne die Seite umzubauen.'
          },
          { from: 'me', text: 'Dann mach daraus einen Pull Request.' },
          {
            from: 'agent',
            text: 'Im Zweig „Suchindex bauen“ liegt der Entwurf #41. Filter und Tastaturbedienung können darauf aufbauen.'
          }
        ]
      },
      {
        id: 'index',
        createdByAgent: true,
        project: 'shop',
        title: 'Suchindex bauen',
        gist: 'Unscharfer Vergleich in einem eigenen Index',
        status: 'needs-you',
        provider: 'Claude',
        age: 'gerade eben',
        parent: 'suche',
        pull: 'p41',
        model: 'Opus',
        context: 61,
        messages: [
          { from: 'me', text: 'Bau den Index aus #41. Halte dich an die Tickets.' },
          { from: 'tool', text: 'src/suche/index.ts geändert', detail: '+84 −12' },
          { from: 'agent', text: 'Der Index steht. Bevor ich weitermache, möchte ich die Tests laufen lassen.' }
        ],
        request: { kind: 'approval', text: 'Darf der Agent die Tests für die Suche ausführen?', command: 'npm test -- suche' }
      },
      {
        id: 'filter',
        project: 'shop',
        title: 'Filter nach Preis',
        changedFiles: ['suche/filter.ts', 'suche/filter.test.ts'],
        gist: 'Preisgrenzen über dem neuen Index',
        status: 'running',
        provider: 'Codex',
        age: '2 Min.',
        parent: 'p41',
        pull: 'p42',
        model: 'GPT',
        context: 22,
        messages: [
          { from: 'me', text: 'Ergänze Filter für den Preis.' },
          { from: 'agent', text: 'Ich lese zuerst, wie der Index die Felder ablegt.' },
          { from: 'tool', text: 'src/suche/felder.ts gelesen', detail: '61 Zeilen' }
        ]
      },
      {
        id: 'adresse',
        project: 'shop',
        title: 'Lieferadresse prüfen',
        gist: 'Falsche Hausnummern vor dem Kauf erkennen',
        status: 'needs-you',
        provider: 'Claude',
        age: '6 Min.',
        group: 'Kaufabschluss',
        model: 'Sonnet',
        context: 88,
        estimated: true,
        messages: [
          { from: 'me', text: 'Wie verhindern wir Pakete an falsche Hausnummern?' },
          { from: 'agent', text: 'Wir können beim Eintippen prüfen oder erst vor dem Bezahlen.' }
        ],
        request: {
          kind: 'question',
          text: 'Wann soll der Shop die Adresse prüfen?',
          options: ['Beim Eintippen', 'Vor dem Bezahlen', 'Beides']
        }
      },
      {
        id: 'ton',
        project: 'shop',
        title: 'Ton der Fehlermeldungen',
        gist: 'Freundlich, kurz, mit nächstem Schritt',
        status: 'ended',
        provider: 'Claude',
        age: '1 Std.',
        parent: 'adresse',
        model: 'Sonnet',
        context: 96,
        messages: [
          { from: 'me', text: 'Wie soll die Meldung klingen?' },
          {
            from: 'agent',
            text: '„Diese Hausnummer kennen wir nicht. Stimmt die Straße?“ nennt den Grund und den nächsten Schritt.'
          }
        ]
      },
      {
        id: 'fremd',
        project: 'shop',
        title: 'Lager abgleichen',
        gist: 'Läuft im Terminal am Rechner',
        status: 'running',
        provider: 'Claude',
        age: '20 Min.',
        readOnly: true,
        changedFiles: ['lager/abweichungen.md'],
        model: 'Opus',
        context: 44,
        lastKnown: true,
        messages: [
          { from: 'me', text: 'Gleiche die Lagerbestände mit der Datei ab.' },
          { from: 'agent', text: 'Von 312 Artikeln weichen 9 ab. Ich schreibe die Liste nach lager/abweichungen.md.' }
        ]
      },
      {
        id: 'terminal',
        project: 'shop',
        title: 'Deployment-Skript',
        gist: 'Terminal mit Rückfrage',
        status: 'needs-you',
        provider: 'Gemini',
        age: '31 Min.',
        model: 'Gemini',
        context: null,
        messages: [],
        terminal: ['$ ./deploy.sh staging', 'Baue Paket … fertig', 'Ziel: staging.shop.example', '', 'Fortfahren? [j/N] █']
      },
      {
        id: 'startseite',
        project: 'website',
        title: 'Startseite kürzen',
        gist: 'Drei statt neun Abschnitte',
        status: 'ready',
        provider: 'Claude',
        age: '3 Std.',
        model: 'Opus',
        context: 0,
        messages: [
          { from: 'me', text: 'Was kann von der Startseite weg?' },
          { from: 'agent', text: 'Sechs Abschnitte wiederholen sich. Übrig bleiben Angebot, Ablauf und Kontakt.' }
        ]
      }
    ] as Chat[],
    pulls: [
      {
        id: 'p386',
        number: 386,
        project: 'minimap',
        title: 'Remote Control',
        gist: 'Sitemap und User Flows',
        branch: 'feature/remote-sitemap',
        base: 'feature/inbox-git',
        parent: 'idee-386',
        phase: 'open',
        checks: 'none',
        tickets: [],
        workItem: { id: 'sitemap', title: 'Sitemap und User Flows' },
        activity: activity('Clickdummy zur Prüfung · Fassung ' + (packaged?.number ?? 1), 1),
        body: 'Prüfe, wie aus dem ersten Gespräch eine Projektkarte wächst. Alle Änderungen bleiben in diesem Beispiel.',
        studio: design(
          undefined,
          packaged ? { number: packaged.number, pages: packaged.pages, adjustments: packaged.adjustments } : undefined
        )
      },
      {
        id: 'p41',
        number: 41,
        workItem: search,
        activity: activity('Test für kurze Wörter fehlgeschlagen', 2),
        project: 'shop',
        title: 'Suchindex',
        gist: 'Tippfehler finden trotzdem Treffer',
        phase: 'needs-you',
        branch: 'feature/index',
        base: 'main',
        parent: 'suche',
        tickets: ['t1', 't2', 't3'],
        checks: 'red',
        body: 'Die Suche vergleicht unscharf und findet Artikel auch mit Tippfehlern.'
      },
      {
        id: 'p42',
        number: 42,
        workItem: search,
        activity: activity('Autopilot hat den Preisfilter ergänzt', 5),
        project: 'shop',
        title: 'Filter',
        gist: 'Preisgrenzen in der Suche',
        phase: 'autopilot',
        branch: 'feature/filter',
        base: '#41 · feature/index',
        parent: 'p41',
        tickets: ['t4'],
        checks: 'running',
        body: 'Kunden grenzen die Treffer nach dem Preis ein.'
      },
      {
        id: 'p43',
        number: 43,
        workItem: search,
        activity: activity('Zur Prüfung bereitgestellt', 18),
        project: 'shop',
        title: 'Tastaturbedienung',
        gist: 'Treffer mit den Pfeiltasten wählen',
        phase: 'review',
        branch: 'feature/tasten',
        base: '#41 · feature/index',
        parent: 'p41',
        tickets: [],
        checks: 'green',
        body: 'Die Trefferliste lässt sich ohne Maus bedienen.'
      },
      {
        id: 'p44',
        number: 44,
        activity: activity('Abhängigkeit von #42 ergänzt', 37),
        project: 'shop',
        title: 'Zeitraum',
        gist: 'Nur Artikel der letzten Wochen',
        phase: 'open',
        branch: 'feature/zeitraum',
        base: '#42 · feature/filter',
        parent: 'p42',
        tickets: ['t5'],
        checks: 'green',
        blocker: 'wartet auf #42',
        body: 'Ein Filter für neu aufgenommene Artikel.'
      },
      {
        id: 'p7',
        number: 7,
        activity: activity('Startseite auf drei Abschnitte gekürzt', 12),
        project: 'website',
        title: 'Startseite',
        gist: 'Drei Abschnitte statt neun',
        phase: 'open',
        branch: 'feature/startseite',
        base: 'main',
        tickets: [],
        checks: 'green',
        body: 'Die Startseite wird kürzer.'
      }
    ] as Pull[],
    epics: [{ id: 'e1', title: 'Finden', goal: 'Kunden finden in zwei Schritten, was sie suchen.' }],
    features: [
      {
        id: 'f1',
        title: 'Suche mit Tippfehlern',
        epic: 'e1',
        goal: 'Eine Suche ohne Treffer wird selten.',
        tickets: ['t1', 't2', 't3']
      },
      { id: 'f2', title: 'Treffer eingrenzen', epic: 'e1', goal: 'Aus vielen Treffern werden wenige.', tickets: ['t4', 't5'] },
      { id: 'f3', title: 'Newsletter', goal: 'Neuigkeiten einmal im Monat.', tickets: ['t6'] }
    ] as Feature[],
    tickets: [
      {
        id: 't1',
        title: 'Index anlegen',
        state: 'done',
        criteria: [
          { text: 'Der Index entsteht beim Start', met: true },
          { text: 'Neue Artikel stehen nach einer Minute darin', met: true }
        ]
      },
      {
        id: 't2',
        title: 'Unscharf vergleichen',
        state: 'building',
        criteria: [
          { text: '„Trinkflache“ findet die Trinkflasche', met: true },
          { text: 'Kurze Wörter liefern keinen Unsinn', met: false }
        ]
      },
      {
        id: 't3',
        title: 'Keine Treffer erklären',
        state: 'open',
        criteria: [{ text: 'Die Seite nennt eine ähnliche Suche', met: false }]
      },
      { id: 't4', title: 'Preisgrenzen', state: 'building', criteria: [{ text: 'Von und bis lassen sich setzen', met: false }] },
      {
        id: 't5',
        title: 'Zeitraum wählen',
        state: 'open',
        blocker: 'Preisgrenzen',
        criteria: [{ text: 'Vorgabe sind vier Wochen', met: false }]
      },
      { id: 't6', title: 'Anmeldung zum Newsletter', state: 'open', criteria: [{ text: 'Bestätigung per E-Mail', met: false }] }
    ] as Ticket[],
    threads: [
      {
        id: 'i1',
        project: 'shop',
        title: 'Rabatt an der Kasse',
        agent: 'Planer',
        needsYou: true,
        options: ['Rabatt einzeln zeigen', 'Nur die Endsumme zeigen'],
        letters: [
          { from: 'Planer', text: 'Zwei Kunden fragten, wo ihr Rabatt steht. Soll die Kasse ihn einzeln zeigen?', reach: 'local' }
        ]
      },
      {
        id: 'i2',
        project: 'shop',
        title: 'Testlauf am Abend',
        agent: 'Prüfer',
        needsYou: false,
        order: { text: 'Alle Tests einmal am Abend laufen lassen', state: 'waiting' },
        letters: [
          { from: 'Du', text: 'Bitte heute Abend alles einmal durchlaufen lassen.', reach: 'local' },
          { from: 'Prüfer', text: 'Mache ich um 20 Uhr.', reach: 'local' }
        ]
      },
      {
        id: 'i3',
        project: 'website',
        title: 'Startseite auf dem Handy',
        agent: 'Prüfer',
        needsYou: false,
        letters: [{ from: 'Prüfer', text: 'Das Menü passt jetzt in eine Zeile.', reach: 'local' }]
      }
    ] as Thread[],
    agents: [
      {
        id: 'planer',
        name: 'Planer',
        task: 'Schneidet Ideen in Tickets und fragt nach, was fehlt.',
        approved: true,
        abilities: ['Tickets schreiben']
      },
      {
        id: 'pruefer',
        name: 'Prüfer',
        task: 'Lässt Tests laufen und fasst zusammen, was rot ist.',
        approved: true,
        abilities: ['Befehle ausführen']
      },
      {
        id: 'entwicklung',
        name: 'Entwickler',
        task: 'Setzt eine abgenommene Fassung in der App um und legt das Ergebnis zur Prüfung vor.',
        approved: true,
        abilities: ['Dateien ändern']
      },
      {
        id: 'triage',
        name: 'Triage',
        task: 'Liest neue Tickets und nennt offene Fragen.',
        approved: false,
        abilities: ['Tickets schreiben']
      }
    ] as Agent[],
    watchers: [
      {
        id: 'w1',
        project: 'shop',
        event: 'pull.checks-failed',
        agent: 'pruefer',
        prompt: 'Nenne die Ursache der roten Prüfung.',
        state: 'active',
        last: { at: 'heute, 9:12', chat: 'index' }
      }
    ] as Watcher[]
  }
}
