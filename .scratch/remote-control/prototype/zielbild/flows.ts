/** Der Erststart, die zwölf Prüfwege und die Arbeit am Studio-Entwurf. Ein Schritt benennt das Ziel und beobachtet nur den simulierten Zustand. */
import { archiveBranches } from './data'
import { firstChat, firstPull, revision, startProject } from './first-project'
import type { ViewId } from './map'
import {
  addressIdea,
  chatOf,
  chooseProject,
  counts,
  here,
  ideaAnswer,
  jump,
  openTree,
  pullOf,
  reset,
  resumeReply,
  s
} from './store'

function step(
  view: ViewId | 'R0' | 'R7',
  title: string,
  goal: string,
  hint: string,
  outcome: string,
  reached: () => boolean | undefined
) {
  return { view, title, goal, hint, outcome, reached }
}
const at = (view: ViewId, id?: string) => here.value.view === view && (!id || here.value.id === id)
const currentChat = () => chatOf(here.value.id)
const currentPull = () => pullOf(here.value.id)
const currentFeature = () => s.features.find((item) => item.id === here.value.id)
const watcher = () => s.watchers.find((item) => item.event === 'ticket.created' && item.agent === 'triage')
const discount = () => s.threads.find((item) => item.id === 'i1')
export function discountDecision() {
  const thread = discount()
  return thread?.decisionId ? thread.letters.find((letter) => letter.id === thread.decisionId) : undefined
}
const followUp = () => (s.createdPull && pullOf(s.createdPull)?.parent === 'p42' ? s.createdPull : undefined)
// Prüfe die Zusammenhänge der neu entstandenen Objekte. Beispielnamen sind keine Passwörter.
const newChat = () => currentChat()?.id.startsWith('chat-neu-') && !currentChat()?.idea
// Die Prüfhilfe merkt sich die erste gelungene Verbindung. Ein weiterer Entwurf darf den Prüfgegenstand nicht wechseln.
let conceptId: string | undefined
const concept = () => chatOf(conceptId)
function combined() {
  const chat = currentChat()
  if (!at('C3') || !chat?.request || !addressIdea(chat)) return false
  conceptId = chat.id
  return true
}
export function otherConcept(step: number) {
  const chat = currentChat()
  if (step === 0 && chat?.id.startsWith('idee-neu-') && !addressIdea(chat))
    return 'Für diesen Weg gehören „Lieferadresse prüfen“ und „Ton der Fehlermeldungen“ zusammen.'
  const answer = ideaAnswer(concept())
  if (step === 1 && answer && answer !== 'Adresse prüfen')
    return 'Du hast einen anderen Schwerpunkt gewählt. Für diesen Weg beginnt die Arbeit mit der Adresse.'
}
const ideaPull = () => (s.createdPull && concept()?.pull === s.createdPull ? pullOf(s.createdPull) : undefined)
const checkout = () => s.epics.find((item) => item.id.startsWith('epic-neu-') && item.title.trim())
const delivery = () => {
  const epic = checkout()
  return epic && s.features.find((item) => item.epic === epic.id && item.title.trim())
}
function sameTickets(ids: string[]) {
  const tickets = delivery()?.tickets
  return ids.length === 2 && tickets?.length === 2 && tickets.every((id) => ids.includes(id))
}
const localPlan = () => s.pulls.find((item) => !item.planned && item.id.startsWith('plan-neu-') && sameTickets(item.tickets))

const studioBook = () => pullOf('p386')?.studio
const draftNow = () => studioBook()?.editions.at(-1)
const withJob = (kind: 'design' | 'plan' | 'implementation') =>
  at('C3') ? studioBook()?.jobs.findLast((job) => job.kind === kind && job.chat === here.value.id) : undefined
const workTicket = () => s.tickets.find((t) => t.source?.pull === 'p386' && t.source.version === studioBook()?.accepted)
const sessionsAtPull = () =>
  new Set(
    studioBook()
      ?.jobs.filter((job) => job.state === 'ready' && chatOf(job.chat)?.pull === 'p386')
      .map((job) => job.kind)
  ).size

export interface Flow {
  id: string
  title: string
  question: string
  relation: string
  countercheck: string
  steps: ReturnType<typeof step>[]
  start: () => void
}

export const flows: Flow[] = [
  {
    id: 'Start',
    question: 'Welche Belege erklären, was aus der ersten Idee geworden ist?',
    title: 'Vom ersten Chat zum Ergebnis',
    relation:
      'Ein Gespräch behält seine Kennung. Der Prüfchat verweist auf die Idee, der PR auf den Prüfchat und der nächste Auftrag auf den tatsächlichen Ausgang. Ein neuer Prüfstand bleibt im selben Gespräch.',
    countercheck:
      'Im Studio nachbessern und den zweiten Stand bestätigen. Am Rechner „Ohne Merge geschlossen“ einspielen. Der Pfad muss die offene Umsetzung benennen. Im Folgechat nur das Prüfziel und den Ausgang übernehmen.',
    steps: [
      step(
        'R0',
        'Minimap installieren',
        'Starte die Einrichtung am Rechner.',
        'Wähle „Installation durchspielen“. Das Gerät bleibt unverändert.',
        'Minimap fragt nach dem ersten Projekt.',
        () => s.first?.stage === 'folder'
      ),
      step(
        'R0',
        'Projekt wählen',
        'Gib dem ersten Projekt einen Namen.',
        'Nutze „Leseliste“ oder einen eigenen Namen. Tippe auf „Einrichtung prüfen“.',
        'Die Vorschau nennt Ordner und Dateien.',
        () => s.first?.stage === 'preview'
      ),
      step(
        'R0',
        'Einrichtung prüfen',
        'Prüfe, was im leeren Projekt entsteht, und öffne das erste Gespräch.',
        'Öffne „Dateien ansehen“, dann „Einrichten und Chat öffnen“.',
        'Der erste Chat fragt „Was wollen wir als Erstes bauen?“',
        () => at('C3', firstChat) && !!s.first?.blank
      ),
      step(
        'C3',
        'Idee beschreiben',
        'Erzähle Minimap, was du bauen möchtest und wozu.',
        'Für die interaktive Leseliste „Beispiel einsetzen“ und senden. Freitext ist möglich.',
        'Das erste Gespräch ist auf der Karte. Minimap fragt nach einem überprüfbaren Ziel.',
        () => !!s.first?.idea && !!chatOf(firstChat)?.request
      ),
      step(
        'C3',
        'Prüfziel klären',
        'Woran lässt sich erkennen, ob die Idee funktioniert?',
        'Wähle den Vorschlag zum Neuladen oder schreibe ein eigenes Prüfziel.',
        'Idee und Prüfziel lassen sich im Entwurf prüfen.',
        () => !!s.first?.criterion
      ),
      step(
        'C3',
        'Entwurf lesen',
        'Vergleiche deine Idee mit dem Prüfziel.',
        'Öffne „Entwurf ansehen“ im ersten Gespräch.',
        'Die Übergabe an Minimap zeigt nur Idee und Prüfziel.',
        () => at('C5', firstChat)
      ),
      step(
        'C5',
        'Prüfchat starten',
        'Lege fest, was Minimap im Studio prüfen soll.',
        'Ändere das Prüfziel bei Bedarf. Starte dann den Prüfchat.',
        'Ein zweites Gespräch verweist auf das erste. Der Auftrag gehört zu einem konkreten Stand.',
        () => !!revision.value && at('C3', revision.value.chat)
      ),
      step(
        'C3',
        'Im Studio prüfen',
        'Prüfe den Entwurf am vereinbarten Ziel. Bestätige erst danach.',
        'Speichere den Artikel und lade die Liste neu. Eigene Entwürfe prüfst du außerhalb des Clickdummys. Trage die Beobachtung ein oder wähle „Nachbessern“.',
        'Deine Beobachtung und die Bestätigung gehören zum selben Prüfstand.',
        () => revision.value?.result === 'accepted'
      ),
      step(
        'C3',
        'PR vorbereiten',
        'Sieh nach, was aus dem Prüfchat veröffentlicht würde.',
        'Öffne „PR erstellen“ neben dem Sendepfeil.',
        'Vor dem Anlegen siehst du Titel, Beschreibung, Leserkreis und Basis.',
        () => at('C7', revision.value?.chat)
      ),
      step(
        'C7',
        'Entwurf anlegen',
        'Prüfe Inhalt, Ziel und Leserkreis. Lege den Beispiel-PR an.',
        'Verwende nur erfundene Daten. Tippe auf „Draft-PR anlegen“.',
        'Der PR hat ein Ticket mit deinem Prüfziel und verweist auf das Gespräch.',
        () => !!firstPull.value && at('B2', firstPull.value.id)
      ),
      step(
        'B2',
        'Umsetzung übergeben',
        'Beauftrage den Autopiloten mit dem Ticket.',
        'Wähle „An Autopilot geben“ und bestätige mit „Übergeben“.',
        'Der Autopilot stellt am PR eine Rückfrage.',
        () => !!firstPull.value?.question
      ),
      step(
        'B2',
        'Rückfrage klären',
        'Entscheide, ob das Prüfziel als Test aufgenommen werden soll.',
        'Antworte am PR. Warte, bis „zur Prüfung“ erscheint.',
        'Der PR ist zur Prüfung bereit. Ein Merge steht noch aus.',
        () => firstPull.value?.phase === 'review'
      ),
      step(
        'R7',
        'PR-Ausgang testen',
        'Spiele in der Prüfhilfe ein, wie die Arbeit am Rechner endet.',
        'Tippe unten auf die Aufgabe und wähle den Ausgang. Im echten Projekt entscheidet der Mensch am Rechner.',
        'Der PR ist gemergt oder ohne Merge geschlossen. Nur beim Merge steht die Änderung in main.',
        () => !!firstPull.value?.outcome
      ),
      step(
        'B2',
        'Herkunft lesen',
        'Finde vom abgeschlossenen PR zur ursprünglichen Idee.',
        'Öffne „Pfad zur Idee“.',
        'Erste Idee, Prüfchat und Pull Request sind drei verknüpfte Stationen.',
        () => !!firstPull.value && at('C6', firstPull.value.id)
      ),
      step(
        'C6',
        'Karte ansehen',
        'Sieh dir an, wie aus den Gesprächen die Projektkarte gewachsen ist.',
        'Tippe auf „Auf Karte zeigen“.',
        'Die Karte wählt denselben PR aus.',
        () => at('C2') && s.mapFocus === firstPull.value?.id
      ),
      step(
        'C2',
        'Zum Stand zurück',
        'Öffne vom ausgewählten PR aus den lesbaren Pfad.',
        'Wähle den PR und „Pfad lesen“.',
        'Der Pfad zeigt den Prüfstand und das tatsächliche Ergebnis.',
        () => !!firstPull.value && at('C6', firstPull.value.id)
      ),
      step(
        'C6',
        'Kontext prüfen',
        'Bereite einen neuen Auftrag mit dem gesicherten Stand vor.',
        'Tippe auf „Mit diesem Stand weiter“.',
        'Alle möglichen Quellen stehen einzeln zur Wahl. Die persönliche Beobachtung ist anfangs abgewählt.',
        () => !!firstPull.value && at('C4', firstPull.value.id)
      ),
      step(
        'C4',
        'Neuer Auftrag',
        'Wähle nur die nötigen Angaben und sende einen Folgeauftrag.',
        'Lass etwa die Idee weg. Frage „Was fehlt noch?“ und sende.',
        'Das Folgegespräch verweist auf den PR und zeigt die übernommenen Angaben, wenn du welche ausgewählt hast.',
        () => !!s.first?.followUp && at('C3', s.first.followUp)
      ),
      step(
        'C3',
        'Pfad prüfen',
        'Verfolge die Herkunft des neuen Gesprächs.',
        'Öffne „Mehr zum Chat“ und dann „Pfad“.',
        'Der Pfad umfasst jetzt vier Stationen. Die ursprüngliche Idee ist erhalten.',
        () => !!s.first?.followUp && at('C6', s.first.followUp)
      ),
      step(
        'C6',
        'Zur ersten Idee',
        'Lies nach, mit welchem Wunsch das Projekt begonnen hat.',
        'Wähle die erste Station im Pfad.',
        'Die erste Nachricht, das Prüfziel und der Weg zum Prüfchat sind wieder erreichbar.',
        () => at('C3', firstChat)
      )
    ],
    start: startProject
  },
  {
    id: 'UC1',
    question: 'Wie erkennst du, welches Gerät du mit dem Projekt verbindest?',
    title: 'Koppeln und erstes Projekt',
    relation:
      'Der Code gehört zu einer Einladung am Rechner. Erst die bestätigte Gerätekennung verbindet dieses Handy mit den freigegebenen Projekten und Rechten.',
    countercheck:
      'Fünfmal einen falschen Code eingeben. Die abgelaufene Einladung ist gesperrt. Mit einem neuen Code ist der Einstieg wieder möglich.',
    steps: [
      step(
        'Z1',
        'Code prüfen',
        'Kopple das Handy. Du kannst vorher einen ungültigen Code ausprobieren.',
        'Versuche 111111. Nimm dann den Beispielcode 426813.',
        'Bei einem Fehler bleibt die Zahl der Versuche sichtbar. Mit dem gültigen Code erscheint die Kennung.',
        () => at('Z2')
      ),
      step(
        'Z2',
        'Gerät erkennen',
        'Vergleiche die Gerätekennung und schließe die Kopplung ab.',
        'Der Beispielknopf steht hier für die Bestätigung am Rechner.',
        'Das Haus zeigt die freigegebenen Projekte ohne alten Wiedereinstieg.',
        () => at('H1') && s.paired && !s.last
      ),
      step(
        'H1',
        'Projekt öffnen',
        'Arbeite im Projekt „Website“ weiter.',
        'Tippe auf die Projektzeile „Website“.',
        'Über der Chatliste steht „Website“.',
        () => at('C1') && s.project === 'website'
      )
    ],
    start: () => {
      jump('Z1')
    }
  },
  {
    id: 'UC2',
    question: 'In welches Projekt führt dich „Weiter, wo du warst“?',
    title: 'Zurückkommen, Projekt wechseln',
    relation:
      'Die letzte Stelle besteht aus Projekt, Art und Kennung des Ziels. Ein Wechsel zu #7 in der Website lässt den Entwurf zur Suche im Shop unberührt.',
    countercheck: '„Projekt öffnet nicht“ einschalten. Das Archiv bleibt erreichbar und der Entwurf im Shop erhalten.',
    steps: [
      step(
        'H1',
        'Anknüpfen',
        'Finde den angefangenen Text zur Suche im Shop.',
        'Nutze „Weiter, wo du warst“.',
        '„Suche verbessern“ öffnet sich mit dem begonnenen Text.',
        () => at('C3', 'suche') && !!s.drafts['suche']
      ),
      step(
        'C3',
        'Projekt wechseln',
        'Sieh nach, ob im Archiv schon Gespräche liegen.',
        'Gehe zum Haus. Wähle das geschlossene „Archiv“ und warte kurz.',
        'Das Archiv zeigt „Noch keine Chats“ und den ersten Schritt.',
        () => at('C1') && s.project === 'archiv'
      ),
      step(
        'C1',
        'Website finden',
        'Wechsle vom Archiv zur Website.',
        'Gehe über das Haus zu „Website“.',
        'Bei „Website“ siehst du die zugehörigen Chats.',
        () => at('C1') && s.project === 'website'
      ),
      step(
        'C1',
        'Unterhaltung',
        'Lies die Rückmeldung zur Startseite auf dem Handy.',
        'Öffne in der Inbox „Startseite auf dem Handy“.',
        'Der Prüfer berichtet vom Menü in einer Zeile.',
        () => at('I2', 'i3')
      ),
      step(
        'I2',
        'Arbeitsstand',
        'Finde die letzte Aktivität an #7 in der Website.',
        'Öffne im Backlog „Startseite“.',
        'Die PR-Übersicht zeigt #7 im richtigen Projekt.',
        () => at('B2', 'p7') && s.project === 'website'
      ),
      step(
        'B2',
        'Zur Projektwahl',
        'Verlasse den PR und prüfe das angebotene Sprungziel.',
        'Tippe auf das Haus.',
        'Der Wiedereinstieg nennt die Website und PR #7.',
        () => at('H1') && s.last?.id === 'p7'
      ),
      step(
        'H1',
        'Zu #7 zurück',
        'Öffne die letzte Arbeit an der Website erneut.',
        'Nimm den Link mit „PR #7“ im Haus.',
        'Die Übersicht zeigt wieder #7.',
        () => at('B2', 'p7')
      ),
      step(
        'B2',
        'Zur Liste',
        'Prüfe, ob du wieder bei den Arbeitsständen der Website landest.',
        'Verwende „Zurück“ im PR.',
        'Du bist im Backlog der Website.',
        () => at('B1') && s.project === 'website'
      )
    ],
    start: () => {
      s.drafts['suche'] = 'Und wie lange dauert der Aufbau des Index?'
      jump('H1')
    }
  },
  {
    id: 'UC3',
    question: 'Welchen Befehl erlaubst du und wie lange gilt das?',
    title: 'Beantworten und freigeben',
    relation:
      'Die Freigabe gilt einem bestimmten Befehl im Chat zur Suche. Die Frage zur Lieferadresse gehört zu einem zweiten Chat. Jede Antwort erledigt genau eine Bitte.',
    countercheck:
      'Einmal „Für diese Session erlauben“ ausprobieren. Der Umfang muss vor der Wahl und im Verlauf erkennbar sein. Den Ablauf danach für die einmalige Freigabe neu starten.',
    steps: [
      step(
        'C3',
        'Befehl prüfen',
        'Erlaube den Suchtest genau einmal.',
        'Prüfe „npm test -- suche“. „Einmal erlauben“ gilt nur jetzt.',
        'Im Verlauf steht die einmalige Freigabe. Die nächste Frage wird angeboten.',
        () => chatOf('index')?.messages.some((item) => item.approval === 'once')
      ),
      step(
        'C3',
        'Nächste Frage',
        'Finde die noch offene Frage zur Lieferadresse.',
        'Nutze „Nächste“ über der Eingabe.',
        'Die Frage zum Zeitpunkt der Prüfung steht im Chat „Lieferadresse prüfen“.',
        () => at('C3', 'adresse') && !!chatOf('adresse')?.request
      ),
      step(
        'C3',
        'Zeitpunkt wählen',
        'Entscheide, wann der Shop die Adresse prüfen soll.',
        'Wähle etwa „Beim Eintippen“ oder schreibe eine eigene Antwort.',
        'Die Antwort steht im Verlauf. Die Frage ist erledigt.',
        () => at('C3', 'adresse') && !chatOf('adresse')?.request
      ),
      step(
        'C3',
        'Ergebnis prüfen',
        'Sieh nach, ob noch ein Chat auf dich wartet.',
        'Gehe zurück zur Chatliste.',
        '„Braucht dich“ steht auf 0. Die bisherigen Chats sind weiter da.',
        () => at('C1') && counts.value.C1 === 0
      )
    ],
    start: () => {
      s.chats = s.chats.filter((chat) => !chat.terminal)
      jump('C3', 'index')
    }
  },
  {
    id: 'UC4',
    question: 'Was übernimmt der neue Zweig aus dem bisherigen Gespräch?',
    title: 'Chat beginnen und führen',
    relation:
      'Der Auftrag startet einen Chat im gewählten Ordner. Ein Worktree erlaubt parallele Arbeit. Ein Zweig verweist auf die ursprüngliche Antwort und hat einen eigenen Verlauf.',
    countercheck:
      'Im belegten Hauptordner mit Anhang senden. Der Start scheitert. Text und Anhang müssen für einen erneuten Versuch stehen bleiben.',
    steps: [
      step(
        'C1',
        'Auftrag geben',
        'Beauftrage den Agenten, die Suche zu prüfen.',
        'Schreibe unten „Prüfe die Suche“ und tippe auf „Senden“.',
        'Der Auftrag steht im neuen Chat. Der Hauptordner ist belegt.',
        () => at('C4') && !!s.drafts['new-shop']
      ),
      step(
        'C4',
        'Ordner wählen',
        'Beginne die Arbeit parallel zum laufenden Chat.',
        'Wähle „Neuer Worktree“ und sende den Auftrag.',
        'Der neue Chat beginnt im eigenen Ordner und stellt eine Rückfrage.',
        () => at('C3') && newChat() && !!currentChat()?.worktree && currentChat()?.request?.kind === 'question'
      ),
      step(
        'C3',
        'Rückfrage',
        'Gib dem Agenten die Richtung vor.',
        'Wähle etwa „Ja, umsetzen“.',
        'Deine Antwort erscheint im Verlauf. Eine Antwort lässt sich abzweigen.',
        () =>
          at('C3') &&
          !!currentChat()?.id.startsWith('chat-neu-') &&
          currentChat()?.messages.some((item) => item.response === 'question')
      ),
      step(
        'C3',
        'Abzweigen',
        'Verfolge nur den Suchindex in einem eigenen Zweig.',
        'Wähle „Abzweigen“ an einer Antwort. Sende „Nur den Index prüfen“.',
        'Ein neuer Chat zeigt einen Verweis zum ursprünglichen Auftrag.',
        () => at('C3') && !!currentChat()?.id.startsWith('zweig-neu-') && !!currentChat()?.parent?.startsWith('chat-neu-')
      ),
      step(
        'C3',
        'Zum Ursprung',
        'Prüfe, ob der ursprüngliche Auftrag erhalten blieb.',
        'Gehe aus dem Zweig zurück.',
        'Du siehst den ersten Auftrag ohne die Nachricht aus dem Zweig.',
        () => at('C3') && newChat() && s.chats.some((chat) => chat.id.startsWith('zweig-neu-') && chat.parent === here.value.id)
      )
    ],
    start: () => jump('C1')
  },
  {
    id: 'UC5',
    question: 'Welche Quellen erklären den Auftrag und was wurde schon geprüft?',
    title: 'Von der Idee zum Autopiloten',
    relation:
      'Aus den beiden Chats entsteht ein Ideengespräch. Sein Entwurf bündelt zwei Tickets. Erst nach der Prüfung in C7 gehören sie zum neuen PR, den der Autopilot bearbeitet.',
    countercheck: 'Vor der Übergabe die Verbindung trennen. Die Arbeit kann erst beginnen, wenn die Verbindung wieder steht.',
    steps: [
      step(
        'C2',
        'Chats verbinden',
        'Erstelle aus den beiden ausgewählten Gesprächen eine Idee.',
        'Prüfe die Auswahl und tippe auf „2 zusammenführen“.',
        'Ein eigener Chat fragt, womit die Arbeit beginnen soll.',
        combined
      ),
      step(
        'C3',
        'Schwerpunkt',
        'Beginne mit der Prüfung der Adresse.',
        'Antworte „Adresse prüfen“.',
        'Der Entwurf ist erreichbar. Die Frage ist erledigt.',
        () => at('C3', conceptId) && ideaAnswer(concept()) === 'Adresse prüfen'
      ),
      step(
        'C3',
        'Idee prüfen',
        'Sieh dir Ergebnis, Entscheidungen und geplante Tickets an.',
        'Öffne „Entwurf ansehen“.',
        'Der Entwurf enthält zwei Tickets.',
        () => !!concept() && at('C5', concept()?.id)
      ),
      step(
        'C5',
        'Ziel prüfen',
        'Finde heraus, wer den PR lesen könnte.',
        'Wähle „PR-Entwurf prüfen“. Kontrolliere Ziel, Öffentlichkeit und Basis.',
        'Du siehst das öffentliche Ziel. Der PR wurde noch nicht angelegt.',
        () => !!concept() && at('C7', concept()?.id)
      ),
      step(
        'C7',
        'Entwurf anlegen',
        'Lege einen Entwurfs-PR für die Idee an.',
        'Nutze „Draft-PR anlegen“ nach der Prüfung.',
        'Die Übersicht zeigt den neuen Entwurf mit beiden Tickets.',
        () => !!ideaPull() && at('B2', ideaPull()?.id) && currentPull()?.tickets.length === 2
      ),
      step(
        'B2',
        'Übergeben',
        'Lass den Autopiloten die Tickets bearbeiten.',
        'Warte bis der Chat frei ist. „An Autopilot geben“ und „Übergeben“ starten das Beispiel.',
        'Der Autopilot beginnt und stellt nach kurzer Zeit eine Frage.',
        () => !!ideaPull() && at('B2', ideaPull()?.id) && !!currentPull()?.question
      ),
      step(
        'B2',
        'Antwort geben',
        'Entscheide, ob auch ein ungültiger Wert geprüft werden soll.',
        'Antworte im PR und warte auf „zur Prüfung“.',
        'Die Arbeit ist zur Prüfung bereit.',
        () => !!ideaPull() && at('B2', ideaPull()?.id) && currentPull()?.phase === 'review'
      ),
      step(
        'B2',
        'Im Backlog',
        'Prüfe den neuen Arbeitsstand im Überblick.',
        'Öffne das Backlog. Lies die letzte Aktivität.',
        'Der neue Entwurf ist mit „Arbeit zur Prüfung bereitgestellt“ zu sehen.',
        () => at('B1') && ideaPull()?.phase === 'review' && ideaPull()?.project === s.project
      )
    ],
    start: () => {
      conceptId = undefined
      s.mapFocus = 'adresse'
      s.mapPick = ['adresse', 'ton']
      jump('C2')
    }
  },
  {
    id: 'UC6',
    question: 'Was ist der Ursprung des Folge-PR und worauf baut er gerade auf?',
    title: 'Folge-PR abzweigen',
    relation:
      'Der neue PR und seine Session stammen von #42 ab. Der Pfad hält diesen Ursprung fest, auch wenn sich die Git-Basis ändert. Der bereits vorhandene Folge-PR #44 bleibt ein eigener Eintrag.',
    countercheck:
      '„PR-Basis hat sich geändert“ und „GitHub antwortet nicht“ einstellen. Warnung und Ziel müssen sichtbar bleiben. Die vorhandene Arbeit darf nur einmal angelegt werden.',
    steps: [
      step(
        'B2',
        'Folge-PR',
        'Beginne eine neue Änderung auf der Basis von #42.',
        'Wähle „PR abzweigen“ in der Übersicht.',
        'Die Vorschau nennt #42 und feature/filter.',
        () => at('C7', 'p42')
      ),
      step(
        'C7',
        'Basis prüfen',
        'Prüfe die Basis und lege „Ergebnisse merken“ als Entwurf an.',
        'Gib einen Titel ein und wähle „Draft-PR anlegen“.',
        'Der neue PR baut auf #42 auf.',
        () => at('B2') && !!followUp() && here.value.id === followUp()
      ),
      step(
        'B2',
        'Session öffnen',
        'Finde die Arbeitssitzung des neuen Entwurfs.',
        'Wähle „Zur Session“.',
        'Der Chat gehört zu dem neuen PR.',
        () => at('C3') && !!followUp() && currentChat()?.pull === followUp()
      ),
      step(
        'C3',
        'Herkunft',
        'Finde heraus, aus welchem PR die Session entstanden ist.',
        'Öffne „Mehr zum Chat“ und dort „Pfad“.',
        'Der Pfad enthält Pull Request #42.',
        () => at('C6') && !!followUp() && currentChat()?.pull === followUp()
      ),
      step(
        'C6',
        'Karte prüfen',
        'Verorte die neue Arbeit im Baum.',
        'Nutze „Auf Karte zeigen“.',
        'Die Karte zeigt den neuen Eintrag unter #42.',
        () => at('C2') && !!followUp() && s.mapFocus === followUp()
      ),
      step(
        'C2',
        'Zurück zum Pfad',
        'Gehe von der Karte einen Schritt zurück.',
        'Tippe auf „Zurück“.',
        'Im Pfad steht weiterhin #42 als Ursprung.',
        () => at('C6') && !!followUp() && currentChat()?.pull === followUp()
      ),
      step(
        'C6',
        'Zurück zum Chat',
        'Kehre in die Session des Folge-PRs zurück.',
        'Tippe noch einmal auf „Zurück“.',
        'Du siehst den Chat zu „Ergebnisse merken“.',
        () => at('C3') && !!followUp() && currentChat()?.pull === followUp()
      ),
      step(
        'C3',
        'Zurück zum PR',
        'Öffne wieder die Übersicht des Folge-PRs.',
        'Gehe vom Chat aus zurück.',
        'Die Übersicht gehört zum neuen Entwurf auf Basis von #42.',
        () => at('B2') && !!followUp() && here.value.id === followUp()
      )
    ],
    start: () => jump('B2', 'p42')
  },
  {
    id: 'UC7',
    question: 'Welche Arbeit bleibt ohne Git im Projekt erhalten?',
    title: 'Vom Feature zum Arbeitsstand',
    relation:
      'Das Epic enthält das Feature, das Feature die beiden Tickets. Aus ihrer Auswahl entsteht ein Plan. Beim Übernehmen bleiben dieselben Tickets mit dem lokalen PR verknüpft, auch ohne Git.',
    countercheck: 'Nach „Auswahl planen“ zurückgehen. Bei derselben Auswahl den Plan erneut öffnen und Titel und Tickets prüfen.',
    steps: [
      step(
        'B3',
        'Epic anlegen',
        'Fasse die Arbeit am Kaufabschluss in einem Epic zusammen.',
        'Tippe auf „Epic“ und trage „Kaufabschluss“ ein.',
        'Das Epic hat einen Namen. Darin kannst du ein Feature anlegen.',
        () => !!checkout() && at('B4', checkout()?.id)
      ),
      step(
        'B4',
        'Feature anlegen',
        'Ordne die Lieferadresse dem neuen Epic zu.',
        '„Feature anlegen“ öffnet den Eintrag. Nenne ihn „Lieferadresse“.',
        'Unter dem Namen kannst du das erste Ticket eintragen.',
        () => !!delivery() && at('B4', delivery()?.id)
      ),
      step(
        'B4',
        'Tickets erfassen',
        'Teile die Prüfung von Straße und Ort in zwei Tickets auf.',
        'Lege „Straße prüfen“ und „Ort prüfen“ als einzelne Tickets an.',
        'Beide Tickets stehen im selben Feature.',
        () => !!delivery() && at('B4', delivery()?.id) && currentFeature()?.tickets.length === 2
      ),
      step(
        'B4',
        'Auswahl planen',
        'Plane die beiden Tickets gemeinsam.',
        'Hake beide an und wähle „PR planen mit 2 Tickets“.',
        'Der Plan nennt beide Tickets in der gewählten Reihenfolge.',
        () => at('B7') && sameTickets(s.plans[s.project + '/new']?.tickets ?? [])
      ),
      step(
        'B7',
        'Plan sichern',
        'Gib dem Plan einen Titel und lege ihn für später ab.',
        'Trage „Adresse prüfen“ ein und wähle „Als Entwurf sichern“.',
        'Der Entwurf erscheint in „Planung“.',
        () => at('B5') && s.pulls.some((item) => item.planned && sameTickets(item.tickets))
      ),
      step(
        'B5',
        'Plan öffnen',
        'Finde den angefangenen Plan und prüfe seine Tickets.',
        'Öffne den gesicherten Entwurf.',
        'Titel und zwei Tickets sind erhalten.',
        () => at('B7') && !!currentPull()?.planned && sameTickets(currentPull()?.tickets ?? [])
      ),
      step(
        'B7',
        'Übernehmen',
        'Beginne die Arbeit lokal, ohne Git.',
        'Wähle „In Arbeitsstände übernehmen“.',
        'Der Arbeitsstand ist lokal und hat zwei Tickets.',
        () => at('B1') && !!localPlan()
      ),
      step(
        'B1',
        'Ticket öffnen',
        'Finde das erste Ticket im lokalen Arbeitsstand.',
        'Öffne den lokalen PR und darin „Straße prüfen“.',
        'Der Status lässt sich am Ticket ändern.',
        () => at('B6') && localPlan()?.tickets.includes(here.value.id ?? '')
      ),
      step(
        'B6',
        'Erledigen',
        'Schließe genau eines der beiden Tickets ab.',
        'Setze seinen Status auf „erledigt“.',
        'Die Änderung steht am Ticket.',
        () =>
          at('B6') &&
          localPlan()?.tickets.includes(here.value.id ?? '') &&
          s.tickets.some((item) => item.id === here.value.id && item.state === 'done')
      ),
      step(
        'B6',
        'Fortschritt',
        'Prüfe, was sich am Arbeitsstand geändert hat.',
        'Gehe zweimal zurück, bis die Arbeitsstände erscheinen.',
        '„1 von 2 erledigt“ und die letzte Änderung stehen zusammen.',
        () =>
          at('B1') &&
          localPlan()?.tickets.filter((id) => s.tickets.some((item) => item.id === id && item.state === 'done')).length === 1
      )
    ],
    start: () => {
      s.is.noGit = true
      jump('B3')
    }
  },
  {
    id: 'UC8',
    question: 'Welche Regel hat diesen Agenten mit welcher Aufgabe gestartet?',
    title: 'Watcher und Treffer',
    relation:
      'Der Watcher verknüpft Ereignis, Auftrag und freigegebene Agentenfassung. Sein Treffer führt zum gestarteten Chat, aus dem man zum selben Treffer zurückkommt.',
    countercheck:
      'Den Agenten nach der Freigabe bearbeiten und sichern. Eine alte Freigabe darf dem geänderten Agenten keinen neuen automatischen Start erlauben.',
    steps: [
      step(
        'E4',
        'Ereignis',
        'Lass künftig jedes neue Ticket prüfen.',
        'Beginne mit „Watcher“ und wähle „Ticket erstellt“.',
        'Das Formular zeigt das gewählte Ereignis.',
        () => at('E6') && s.watcherDraft.event === 'ticket.created'
      ),
      step(
        'E6',
        'Agent prüfen',
        'Prüfe, welche Rechte „Triage“ für neue Tickets hat.',
        'Wähle Triage und öffne „Agent ansehen“. Du kannst auch schon einen Prompt eintragen.',
        'Du siehst Aufgaben und Rechte von Triage.',
        () => at('E3', 'triage')
      ),
      step(
        'E3',
        'Freigeben',
        'Gib die geprüfte Fassung des Agenten frei.',
        'Tippe auf „Freigeben“.',
        'Du bist wieder beim Watcher. Ein bereits eingegebener Prompt bleibt erhalten.',
        () => at('E6') && s.agents.some((item) => item.id === 'triage' && item.approved)
      ),
      step(
        'E6',
        'Aktivieren',
        'Lass „Triage“ offene Fragen zu neuen Tickets nennen und aktiviere den Watcher.',
        'Trage einen Prompt ein, wähle „Watcher aktivieren“ und bestätige mit „Aktivieren“.',
        'Der Eintrag ist aktiv. Nach ein paar Sekunden kommt der erste Treffer.',
        () => at('E4') && watcher()?.state === 'active' && !!watcher()?.prompt.trim()
      ),
      step(
        'E4',
        'Treffer ansehen',
        'Prüfe, welcher Chat beim ersten Treffer entstanden ist.',
        'Öffne „Ticket erstellt“, sobald der Treffer da ist.',
        'Am Watcher ist die neue Session erreichbar.',
        () => at('E6') && !!watcher()?.last && watcher()?.id === here.value.id
      ),
      step(
        'E6',
        'Chat lesen',
        'Lies die Rückfrage des Agenten im neuen Chat.',
        'Tippe auf „Session öffnen“.',
        'Du siehst die Frage nach mehreren Gutscheinen.',
        () => at('C3') && watcher()?.last?.chat === here.value.id
      ),
      step(
        'C3',
        'Zum Watcher',
        'Gehe zu dem Watcher zurück, der den Chat gestartet hat.',
        'Nutze „Zurück“ im Chat.',
        'Der Auslöser zeigt noch denselben Treffer.',
        () => at('E6') && watcher()?.id === here.value.id
      )
    ],
    start: () => jump('E4')
  },
  {
    id: 'UC9',
    question: 'Wer kann genau diese Nachricht lesen?',
    title: 'Entscheiden und teilen',
    relation:
      'Die Entscheidung gehört zur Unterhaltung mit dem Planer. Die Freischaltung gilt dem Projekt. Erst die Bestätigung der Vorschau veröffentlicht genau die gewählte Nachricht.',
    countercheck:
      'Ohne Wahl eine private Rückfrage schicken. Die Entscheidung bleibt offen. Beim Wechsel in einen Ordner ohne Git bleibt die Nachricht lokal.',
    steps: [
      step(
        'I1',
        'Rabatt prüfen',
        'Finde die offene Entscheidung zum Rabatt.',
        'Öffne „Rabatt an der Kasse“ in der Inbox.',
        'Der Planer zeigt die Möglichkeiten.',
        () => at('I2', 'i1')
      ),
      step(
        'I2',
        'Entscheiden',
        'Wähle eine Variante. Ergänze bei Bedarf eine Notiz.',
        'Tippe etwa auf „Rabatt einzeln zeigen“. Eine Rückfrage allein lässt die Entscheidung offen.',
        'Die Wahl ist markiert und gilt vorerst nur lokal.',
        () => at('I2', 'i1') && !!discount()?.choice
      ),
      step(
        'I2',
        'Teilen einrichten',
        'Prüfe, wohin sich die Entscheidung verteilen lässt.',
        'Tippe auf „Lokal“ und lies Repository, Branch und Leserkreis.',
        'Die Seite zum Teilen zeigt, wer mitlesen kann.',
        () => at('I3')
      ),
      step(
        'I3',
        'Freischalten',
        'Erlaube das Teilen für dieses Projekt.',
        'Wähle „Einschalten“.',
        'Die Auswahl bleibt erhalten. Die einzelne Nachricht ist noch lokal.',
        () => at('I2', 'i1') && !!s.sharing['shop'] && !!discount()?.choice
      ),
      step(
        'I2',
        'Vorschau',
        'Bereite nur diese Nachricht für die Öffentlichkeit vor.',
        'Tippe erneut auf „Lokal“. Ergänze eine Notiz und sende sie zur Vorschau.',
        'Vor dem letzten Tipp siehst du Text, Leserkreis und Ziel.',
        () => at('I2', 'i1') && !!s.publicPreview
      ),
      step(
        'I2',
        'Veröffentlichen',
        'Prüfe und bestätige genau diesen Text.',
        'Tippe auf „Veröffentlichen“ und warte auf die Bestätigung.',
        'Nur diese Nachricht ist veröffentlicht. Die Entscheidung ist erledigt.',
        () => discountDecision()?.reach === 'published' && !discount()?.needsYou
      )
    ],
    start: () => jump('I1')
  },
  {
    id: 'UC10',
    question: 'Welcher Text wird öffentlich und was bleibt beim Projekt?',
    title: 'Feedback geben',
    relation:
      'Der Entwurf für das öffentliche Issue gehört zum Feedback an Minimap. Der begonnene Auftrag im Projekt bleibt getrennt und wird bei der Rückkehr wieder angezeigt.',
    countercheck:
      'Die Rückmeldung über die Einstellungen statt über „Mehr“ öffnen. Nach dem Wechsel muss der angefangene Projekttext noch da sein.',
    steps: [
      step(
        'C3',
        'Feedback finden',
        'Gib aus dem Chat heraus eine Rückmeldung zu Minimap.',
        'Gehe über „Mehr zum Chat“ zu „Feedback zu Minimap“.',
        'Das Feedback hat einen eigenen Verlauf, getrennt vom Projekt.',
        () => at('F1')
      ),
      step(
        'F1',
        'Beschreiben',
        'Beschreibe mit einem Beispielsatz, was dir aufgefallen ist.',
        'Schreibe „Frage fehlt“ und sende den Text.',
        'Minimap fragt nach der Erwartung. Du kannst direkt zur Prüfung gehen.',
        () => at('F1') && s.feedback.messages.length > 1
      ),
      step(
        'F1',
        'Issue prüfen',
        'Kontrolliere Leserkreis, Titel und Beschreibung.',
        'Wähle „Überspringen und prüfen“ oder beantworte die Rückfrage.',
        'Du kannst die Beschreibung vor der Veröffentlichung korrigieren.',
        () => at('F2')
      ),
      step(
        'F2',
        'Veröffentlichen',
        'Veröffentliche das korrigierte Beispiel als Issue.',
        'Prüfe die öffentliche Fassung und tippe auf „Veröffentlichen“.',
        'Im Feedback-Chat steht die Bestätigung zu Issue #412.',
        () => at('F1') && !!s.feedback.issue
      ),
      step(
        'F1',
        'Zur Arbeit',
        'Kehre zum begonnenen Auftrag zurück.',
        'Wähle „Zurück zur Arbeit“.',
        'Im Chat steht noch der Entwurf zu den Umlauten.',
        () => at('C3', 'suche') && !!s.drafts['suche']
      )
    ],
    start: () => {
      s.drafts['suche'] = 'Bitte noch die Umlaute prüfen.'
      jump('C3', 'suche')
    }
  },
  {
    id: 'UC11',
    question: 'Was wartet noch auf Bestätigung und was darf nach einem Entzug nicht wiederkehren?',
    title: 'Abriss, Update, Entzug',
    relation:
      'Die Sendebestätigung gehört zur einzelnen Nachricht. Ein Update erhält den Textentwurf des Chats. Entzieht der Rechner dem Gerät den Zugang, verfallen Entwürfe und Wiedereinstieg.',
    countercheck:
      'Vor dem Update eine Beispieldatei anhängen, das Neuladen abbrechen und erst danach bestätigen. Der Text bleibt in beiden Fällen, die Datei nur beim Abbrechen.',
    steps: [
      step(
        'C3',
        'Getrennt senden',
        'Schicke die vorbereitete Nachricht trotz Trennung ab.',
        'Tippe auf „Senden“.',
        'Die Nachricht ist als „Unbestätigt“ markiert.',
        () => chatOf('suche')?.messages.some((item) => item.pending)
      ),
      step(
        'C3',
        'Verbinden',
        'Stelle die Verbindung wieder her. Prüfe, wie oft die Nachricht ankommt.',
        'Schalte unter „Prototyp“ und „Lagen“ den Schalter „Getrennt“ aus.',
        'Die Markierung verschwindet. Es kommt genau eine Bestätigung.',
        () => !s.is.offline && !chatOf('suche')?.messages.some((item) => item.pending)
      ),
      step(
        'C3',
        'Aktualisieren',
        'Beginne einen neuen Text und lade die neue Fassung.',
        'Schreibe einen Entwurf. Optional eine Testdatei anhängen. Tippe auf „Neu laden“ und beachte den Hinweis.',
        'Der Text ist noch da. Ein Anhang wäre nach der Bestätigung entfernt.',
        () => s.reloadedDraft === 'suche' && !!s.drafts['suche']?.trim()
      ),
      step(
        'C3',
        'Zugriff beenden',
        'Simuliere, dass der Rechner diesem Handy den Zugang entzieht.',
        'Wähle unter „Prototyp“ und „Lagen“ die Aktion „Zugriff entziehen“.',
        'Das Handy erklärt das Ende des Zugriffs und bietet eine neue Kopplung an.',
        () => at('Z3') && !s.paired
      ),
      step(
        'Z3',
        'Neu koppeln',
        'Verbinde das Handy wieder mit dem Rechner.',
        'Nutze „Neu koppeln“ und gib 426813 ein.',
        'Die Gerätekennung erscheint erneut.',
        () => at('Z2')
      ),
      step(
        'Z2',
        'Neustart prüfen',
        'Vergleiche und bestätige die Kennung. Ist noch etwas vom alten Zugriff sichtbar?',
        'Bestätige die Kopplung am Beispielrechner.',
        'Das Haus öffnet sich ohne alten Entwurf und ohne letztes Sprungziel.',
        () => at('H1') && s.paired && !s.last && !s.drafts['suche']
      )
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
    question: 'Welche der drei Arbeiten braucht jetzt deine Entscheidung?',
    title: 'Produktsuche',
    relation:
      'Die Produktsuche fasst #41, #42 und #43 zusammen. Jeder PR behält seine letzte Aktivität und seinen Status. Für die Gruppe zählt der dringendste Status.',
    countercheck:
      'Bei #41 die rote Prüfung lesen und die lokalen Tests im Chat davon unterscheiden. Der Arbeitsstand zählt weiter einmal, solange ein PR Aufmerksamkeit braucht.',
    steps: [
      step(
        'B1',
        'Fehler finden',
        'Welcher PR der Produktsuche braucht Aufmerksamkeit? Öffne ihn.',
        'Lies die drei Aktivitäten. Beginne mit #41 „Suchindex“.',
        'Die Übersicht zeigt die rote Prüfung von #41.',
        () => at('B2', 'p41')
      ),
      step(
        'B2',
        'Zum Arbeitsstand',
        'Kehre zum gemeinsamen Arbeitsstand zurück.',
        'Gehe in der PR-Übersicht zurück.',
        'Die drei PRs gehören weiterhin zur Produktsuche.',
        () => at('B1')
      ),
      step(
        'B1',
        'Arbeit verfolgen',
        'Finde die laufende Arbeit am Preisfilter.',
        'Öffne #42 „Filter“.',
        'Der Autopilot arbeitet an #42.',
        () => at('B2', 'p42')
      ),
      step(
        'B2',
        'Prüfung finden',
        'Öffne den PR, den du schon prüfen kannst.',
        'Gehe zurück zur Produktsuche und öffne #43 „Tastaturbedienung“.',
        'Die Übersicht von #43 zeigt „zur Prüfung“.',
        () => at('B2', 'p43')
      ),
      step(
        'B2',
        'Gruppe prüfen',
        'Vergleiche zum Schluss wieder alle drei Aktivitäten.',
        'Gehe zurück ins Backlog.',
        'Ein Arbeitsstand enthält drei Einträge mit eigenem Status.',
        () => at('B1')
      )
    ],
    start: () => jump('B1')
  },
  {
    id: 'Studio',
    question: 'Welche Fassung wird umgesetzt und wie kommst du zur Rückmeldung zurück?',
    title: 'Clickdummy am PR verbessern',
    relation:
      'Die Seite und der Prüfschritt gehören zur Rückmeldung. Die Änderung gehört zur Session des Clickdummys. Der Plan und das Umsetzungsticket behalten den Verweis auf die abgenommene Fassung.',
    countercheck:
      'Ändere nach der Abnahme eine zweite Seite. Öffne das erste Ticket erneut. Es zeigt weiterhin den abgenommenen Stand und weist auf die neuere Fassung hin.',
    steps: [
      step(
        'B1',
        'PR finden',
        'Öffne den Entwurf von Remote Control im Backlog.',
        'Wähle „Remote Control“ unter „Offen“.',
        'Die Übersicht zeigt den Clickdummy am Beispiel-PR #386.',
        () => at('B2', 'p386')
      ),
      step(
        'B2',
        'Clickdummy öffnen',
        'Probiere den Entwurf direkt im PR aus.',
        '„Clickdummy öffnen“ führt zunächst zur Chatliste.',
        'Eine spielbare Seite mit Fassung und Zugang zur Bearbeitung ist geöffnet.',
        () => at('B9', 'p386') && !!draftNow()?.seen
      ),
      step(
        'B9',
        'Seite ändern',
        'Gib dem Agenten eine Beobachtung und eine konkrete Änderung mit.',
        'Unter „Bearbeiten“ kannst du ein Beispiel einsetzen. Fülle auch „Beobachtung“ aus und tippe auf „Änderung beauftragen“.',
        'Die Design-Session nennt Fassung, Seite und Änderung.',
        () => !!withJob('design')
      ),
      step(
        'C3',
        'Vorschlag abwarten',
        'Warte ab, bis der Agent die nächste Fassung vorlegt.',
        'Bei einem Abbruch führt „Zum PR“ zum erneuten Start.',
        'Die Vorschau ist bereit. Die Abnahme steht aus.',
        () => withJob('design')?.state === 'ready' && !!draftNow()?.feedback
      ),
      step(
        'C3',
        'Entwurf prüfen',
        'Lies nach, was sich an dieser Stelle geändert hat.',
        'Tippe auf „Entwurf prüfen“.',
        'Im Studio stehen Auftrag und Änderung beieinander.',
        () => at('B8', 'p386') && !here.value.panel && !!draftNow()?.feedback
      ),
      step(
        'B8',
        'Fassung ansehen',
        'Prüfe die bearbeitete Seite im neuen Stand.',
        '„Vorher“ öffnet die letzte Fassung. „Öffnen“ mit der höheren Nummer führt zur neuen Seite.',
        'Du siehst die Änderung im vollständigen Clickdummy.',
        () =>
          at('B9', 'p386') &&
          !here.value.preview?.readOnly &&
          here.value.preview?.version === draftNow()?.number &&
          !!draftNow()?.seen
      ),
      step(
        'B9',
        'Zur Prüfung',
        'Kehre mit deinem Eindruck zum Studio zurück.',
        'Tippe oben links auf den Rückpfeil.',
        'Die Abnahme steht für die geöffnete Fassung bereit.',
        () => at('B8', 'p386') && !here.value.panel
      ),
      step(
        'B8',
        'Abnahme festhalten',
        'Bestätige im Beispiel die geprüfte Fassung.',
        '„Fassung abnehmen“ und „Abnahme bestätigen“. Bei „Nachbessern“ bearbeitest du die Seite erneut.',
        'Die Fassung bleibt unverändert abrufbar.',
        () => at('B8', 'p386') && draftNow()?.decision === 'accepted'
      ),
      step(
        'B8',
        'Umsetzung planen',
        'Leite aus dem abgenommenen Stand einen Auftrag für die App ab.',
        'Tippe auf „Umsetzung planen“.',
        'Titel, Prüfziel und Agent sind vor dem Start sichtbar.',
        () => at('B8', 'p386') && here.value.panel === 'plan'
      ),
      step(
        'B8',
        'Planung starten',
        'Prüfe das Ziel und starte die Planung.',
        'Sieh den Startauftrag an und tippe auf „Planung starten“.',
        'Eine eigene Session legt das Umsetzungsticket als Beispiel an.',
        () => withJob('plan')?.state === 'ready' && !!workTicket()
      ),
      step(
        'C3',
        'Ticket prüfen',
        'Folge dem Auftrag zum Umsetzungsticket.',
        'Öffne das Ticket aus der Antwort der Planung.',
        'Das Ticket nennt den PR, die abgenommene Fassung und das Kriterium.',
        () => at('B6') && workTicket()?.id === here.value.id
      ),
      step(
        'B6',
        'Umsetzung starten',
        'Beauftrage die Umsetzung im Beispiel.',
        'Prüfe Agent und Startauftrag. Tippe auf „Umsetzung starten“.',
        'Eine weitere Session arbeitet am selben PR auf der festgelegten Grundlage.',
        () => !!withJob('implementation')
      ),
      step(
        'C3',
        'Ergebnis öffnen',
        'Öffne das bereitgestellte Ergebnis.',
        'Warte auf die Antwort und tippe auf „Ergebnis prüfen“.',
        'Das Ticket steht zur Prüfung. Es wurde noch kein Kriterium bestätigt.',
        () => at('B6') && workTicket()?.id === here.value.id && workTicket()?.state === 'review'
      ),
      step(
        'B6',
        'Grundlage lesen',
        'Rufe vom Ticket aus die zugrunde liegende Fassung auf.',
        '„Abgenommene Fassung“ öffnet den Referenzstand.',
        'Die Vorschau ist schreibgeschützt und trägt die Nummer aus dem Ticket.',
        () =>
          at('B9', 'p386') &&
          !!here.value.preview?.readOnly &&
          !here.value.preview.trial &&
          !!here.value.preview.loaded &&
          here.value.preview.version === workTicket()?.source?.version
      ),
      step(
        'B9',
        'Zum Kriterium',
        'Kehre zum Prüfziel zurück.',
        'Verlasse die Vorschau über den Pfeil oben. Ein echtes Testergebnis brauchst du erst in der App.',
        'Das Ticket bleibt offen zur Prüfung.',
        () => at('B6') && workTicket()?.id === here.value.id && workTicket()?.state === 'review'
      ),
      step(
        'B6',
        'App ausprobieren',
        'Spiele die Umsetzung als Beispiel durch.',
        '„App-Beispiel prüfen“ öffnet die Seite aus dem Ticket.',
        'Du siehst die Fassung mit einem Weg für Feedback.',
        () => at('B9', 'p386') && !!here.value.preview?.loaded && here.value.preview.trial === workTicket()?.id
      ),
      step(
        'B9',
        'Beobachtung notieren',
        'Halte fest, wie gut die Seite funktioniert.',
        'Tippe auf „Feedback“. Trage eine Beobachtung und bei Bedarf eine Verbesserungsidee ein. Wähle „Am Ticket festhalten“.',
        'Die Rückmeldung nennt die Seite und die Breite im Beispiel. Das Kriterium bleibt offen.',
        () => at('B6') && workTicket()?.id === here.value.id && !!workTicket()?.source?.notes.length
      ),
      step(
        'B6',
        'Zurück in den Entwurf',
        'Übernimm die Rückmeldung in den nächsten Entwurf.',
        '„Im Entwurf öffnen“ bringt dich zur aktuellen Fassung. Bei einem Ablauf gehe bis zum angegebenen Schritt.',
        'Die Rückmeldung ist am passenden Ort eingetragen. Noch ist kein Auftrag gestartet.',
        () =>
          at('B9', 'p386') &&
          !!here.value.preview?.report &&
          !!here.value.preview.loaded &&
          workTicket()?.source?.notes.some((note) => note.id === here.value.preview?.report)
      ),
      step(
        'B9',
        'Auftrag abwägen',
        'Prüfe den Vorschlag und kehre ohne neuen Auftrag zum Ticket zurück.',
        'Schließe „Seite bearbeiten“ und tippe oben auf den Rückpfeil.',
        'Der Entwurf ist vorbereitet. Die Grundlage im Ticket bleibt erhalten.',
        () => at('B6') && workTicket()?.id === here.value.id && workTicket()?.state === 'review'
      ),
      step(
        'B6',
        'Arbeit überblicken',
        'Finde am PR die Gespräche zu Entwurf, Planung und Umsetzung.',
        'Unter „Gehört zu“ öffnest du den PR.',
        'Die drei Sessions sind am PR verknüpft. Von dort kannst du weiterarbeiten.',
        () => at('B2', 'p386') && sessionsAtPull() === 3
      )
    ],
    start: () => {
      chooseProject('minimap')
      jump('B1')
    }
  }
]

export function begin(id: string): void {
  reset()
  flows.find((flow) => flow.id === id)?.start()
}

/** Eigene Lage der Prüfhilfe, ohne weitere Ansicht oder vorgegebenen Weg. */
export function openArchiveExample() {
  reset()
  const root = chatOf('startseite')!
  chooseProject(root.project)
  const branches = archiveBranches(root)
  const selected = branches.find((one) => one.title === 'Navigation')!
  const pull = pullOf('p7')!
  selected.pull = pull.id
  pull.parent = selected.id
  s.chats.push(...branches)
  s.last = { view: 'C3', id: root.id }
  openTree(root.id)
  s.mapFocus = selected.id
  jump('C2', 'archiv')
}

/** Der simulierte Abgleich bestätigt jede wartende Nachricht genau einmal. */
export function reconnect(): void {
  for (const chat of s.chats) {
    resumeReply(chat)
    if (!chat.messages.some((message) => message.pending)) continue
    for (const message of chat.messages) message.pending = undefined
    chat.messages.push({ from: 'agent', text: 'Angekommen. Ich kümmere mich darum.' })
  }
  for (const thread of s.threads) {
    for (const letter of thread.letters)
      if (!s.is.noGit && s.sharing[thread.project] && letter.reach === 'pending') letter.reach = 'published'
  }
}
