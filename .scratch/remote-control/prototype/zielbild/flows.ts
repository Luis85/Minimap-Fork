/** Die zwölf Abläufe aus `../../specs/zielbild/user-flows.md`: womit jeder beginnt und was man antippt. */
import { jump, reset, s } from './store'

export const flows: { id: string; title: string; steps: string[]; start: () => void }[] = [
  {
    id: 'UC1',
    title: 'Koppeln und erstes Projekt',
    steps: ['Falschen Code versuchen, dann 426813', 'Kennung vergleichen, bestätigen', '„Website“ antippen'],
    start: () => {
      jump('Z1')
    }
  },
  {
    id: 'UC2',
    title: 'Zurückkommen, Projekt wechseln',
    steps: [
      '„Weiter, wo du warst“ antippen',
      'Unten links zum Haus',
      '„Archiv“ öffnen, dann im Haus „Website“ wählen',
      'Inbox öffnen, dann im Backlog die letzte Aktivität an #7 lesen'
    ],
    start: () => {
      s.drafts['suche'] = 'Und wie lange dauert der Aufbau des Index?'
      jump('H1')
    }
  },
  {
    id: 'UC3',
    title: 'Beantworten und freigeben',
    steps: ['Befehl lesen, einmal erlauben', '„Nächste“ führt zur nächsten Frage', 'Eine Antwort wählen'],
    start: () => {
      s.chats = s.chats.filter((chat) => !chat.terminal)
      jump('C3', 'index')
    }
  },
  {
    id: 'UC4',
    title: 'Chat beginnen und führen',
    steps: [
      'Unten einen Auftrag schreiben, senden',
      'Der Ordner ist belegt: Worktree wählen',
      'Senden, Frage beantworten, an einer Antwort abzweigen'
    ],
    start: () => jump('C1')
  },
  {
    id: 'UC5',
    title: 'Von der Idee zum Autopiloten',
    steps: [
      'Die zwei gewählten Chats zusammenführen',
      'Frage beantworten, „Entwurf ansehen“',
      'Draft-PR anlegen, an den Autopiloten geben, seine Frage beantworten und im Backlog „zur Prüfung“ sehen'
    ],
    start: () => {
      s.mapFocus = 'adresse'
      s.mapPick = ['adresse', 'ton']
      jump('C2')
    }
  },
  {
    id: 'UC6',
    title: 'Folge-PR abzweigen',
    steps: [
      'Unten in der Übersicht „PR abzweigen“',
      'Titel nennen, Basis prüfen, anlegen',
      '„Zur Session“, dort „Mehr“ und „Pfad“, dann „Auf Karte zeigen“'
    ],
    start: () => jump('B2', 'p42')
  },
  {
    id: 'UC7',
    title: 'Vom Feature zum Arbeitsstand',
    steps: [
      'Epic „Kaufabschluss“ und darin Feature „Lieferadresse“ anlegen',
      'Zwei Tickets anlegen und anhaken, „PR planen“',
      'Titel nennen, als Entwurf sichern, wieder öffnen, in Arbeitsstände übernehmen, Ticket erledigen und die Aktivität am lokalen Pull Request prüfen'
    ],
    start: () => {
      s.is.noGit = true
      jump('B3')
    }
  },
  {
    id: 'UC8',
    title: 'Watcher und Treffer',
    steps: [
      '„Watcher“ antippen, „Ticket erstellt“ wählen',
      '„Triage“ wählen und Prompt schreiben. Über „Agent ansehen“ freigeben.',
      'Aktivieren und nach dem ersten Treffer den Watcher und seine Session öffnen'
    ],
    start: () => jump('E4')
  },
  {
    id: 'UC9',
    title: 'Entscheiden und teilen',
    steps: [
      '„Rabatt an der Kasse“ öffnen, Möglichkeit wählen',
      '„Lokal“ antippen: Teilen einschalten',
      'Wieder „Lokal“ antippen, Notiz senden, Vorschau prüfen und veröffentlichen'
    ],
    start: () => jump('I1')
  },
  {
    id: 'UC10',
    title: 'Feedback geben',
    steps: [
      '„Mehr“, dann „Feedback zu Minimap“',
      'Beschreiben, prüfen, veröffentlichen',
      '„Zurück zur Arbeit“ öffnet den Chat mit deinem Entwurf'
    ],
    start: () => {
      s.drafts['suche'] = 'Bitte noch die Umlaute prüfen.'
      jump('C3', 'suche')
    }
  },
  {
    id: 'UC11',
    title: 'Abriss, Update, Entzug',
    steps: [
      'Getrennt eine Nachricht senden: „Unbestätigt“',
      'Unter „Lagen“ die Verbindung wiederherstellen und die Bestätigung abwarten',
      'Text tippen, „Neu laden“, dann unter Lagen Zugriff entziehen und neu koppeln'
    ],
    start: () => {
      s.is.offline = true
      s.is.newVersion = true
      s.drafts['suche'] = 'Bitte noch die Umlaute prüfen.'
      jump('C3', 'suche')
    }
  },
  {
    id: 'UC12',
    title: 'Produktsuche',
    steps: [
      'Die drei Aktivitäten unter „Produktsuche“ vergleichen',
      '„#41 · Suchindex“ öffnen und zurückgehen',
      '„#42 · Filter“ und „#43 · Tastaturbedienung“ jeweils öffnen und zurückgehen'
    ],
    start: () => jump('B1')
  }
]

export function begin(id: string): void {
  reset()
  flows.find((flow) => flow.id === id)?.start()
}

/** Der simulierte Abgleich bestätigt jede wartende Nachricht genau einmal. */
export function reconnect(): void {
  for (const chat of s.chats) {
    if (!chat.messages.some((message) => message.pending)) continue
    for (const message of chat.messages) message.pending = undefined
    chat.messages.push({ from: 'agent', text: 'Angekommen. Ich kümmere mich darum.' })
  }
  for (const thread of s.threads) {
    for (const letter of thread.letters) if (letter.reach === 'pending') letter.reach = 'published'
  }
}
