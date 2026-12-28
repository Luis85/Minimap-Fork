/** Erstes Projekt im Clickdummy. Gespräch, Entscheidung, Prüfstand und Ergebnis teilen ihre Kennungen mit der Karte. */
import { computed } from 'vue'
import { finishStudio } from './studio'
import { activity, providerFor, titleFrom, type Chat, type Pull, type ProjectFact } from './data'
import { chatOf, go, here, mergeLabel, newId, openTab, pathTo, pullOf, s, say } from './store'

export const exampleIdea = 'Eine Leseliste, damit ich gute Artikel später wiederfinde.'
export const exampleGoal = 'Ein gespeicherter Artikel bleibt nach dem Neuladen in der Liste.'
export const firstChat = 'erste-idee'
const project = 'anfang'

export interface Revision {
  number: number
  goal: string
  agent: string
  chat: string
  result?: 'accepted' | 'revise'
  observation?: string
  reading: { saved: string[]; visible?: string[] }
  note: string
}

export const initialSelection = () => ({ idea: true, goal: true, observation: false, outcome: true, decision: false })

export interface FirstProject {
  stage: 'install' | 'folder' | 'preview' | 'chat'
  name: string
  idea: string
  criterion: string
  blank?: Chat | undefined
  selection: ReturnType<typeof initialSelection>
  revisions: Revision[]
  request?: string
  followUp?: string
}

export function startProject() {
  s.first = { stage: 'install', name: '', idea: '', criterion: '', selection: initialSelection(), revisions: [] }
  s.project = undefined
  s.last = undefined
  s.projects = []
  s.chats = []
  s.pulls = []
  s.threads = []
  s.agents = []
  s.watchers = []
  s.epics = []
  s.features = []
  s.tickets = []
}

export const inSetup = computed(() => !!s.first && s.first.stage !== 'chat')
export const revision = computed(() => s.first?.revisions.at(-1))
export const pendingReview = computed(() => (revision.value && !revision.value.result ? revision.value : undefined))
export const firstPull = computed(() => pullOf(s.first?.request))
export const hasReadingList = (goal?: string) => s.first?.idea === exampleIdea && goal?.trim() === exampleGoal
export const demo = computed(() => hasReadingList(revision.value?.goal))
export const startBlock = computed(() => {
  if (s.is.noProjects) return 'Gib am Rechner einen Projektordner frei.'
  if (s.is.offline) return 'Getrennt. Verbinde den Rechner, um fortzufahren.'
  if (!s.is.canStart) return 'Erlaube am Rechner „Sessions starten“.'
  return undefined
})

export const assistant = computed(() => s.agents.find((one) => one.id === 'minimap'))
export const agentBlock = computed(() =>
  s.first && !assistant.value?.approved
    ? 'Gib den Agenten ' + (assistant.value?.name || 'Minimap') + ' in den Einstellungen frei.'
    : undefined
)

/** Der leere Einstieg bleibt erreichbar, zählt aber erst nach der ersten Antwort als Gespräch. */
export function finishSetup() {
  const first = s.first
  if (!first?.name.trim() || first.stage !== 'preview' || startBlock.value || s.is.refuseOpen) return
  first.stage = 'chat'
  first.name = first.name.trim()
  first.blank = {
    project,
    id: firstChat,
    title: 'Erster Chat',
    gist: '',
    idea: true,
    model: s.defaults.model,
    status: 'ready',
    provider: providerFor(s.defaults.model),
    age: 'gerade eben',
    context: null,
    messages: []
  }
  s.projects = [{ id: project, name: first.name, open: true }]
  s.agents = [
    { id: 'minimap', name: 'Minimap', task: 'Idee klären und ein Beispiel zur Prüfung vorbereiten.', approved: true, abilities: [] }
  ]
  s.project = s.loadedProject = project
  s.mapFocus = firstChat
  openTab('C1')
  go('C3', firstChat)
}

export function beginIdea(chat: Chat, text: string) {
  const first = s.first
  if (!first || first.blank !== chat || startBlock.value || agentBlock.value) return
  first.idea = text
  chat.title = text === exampleIdea ? 'Artikel wiederfinden' : titleFrom(text)
  chat.gist = text
  chat.agentName = assistant.value?.name
  chat.messages.push(
    { from: 'agent', text: 'Was wollen wir als Erstes bauen?', prompt: true },
    { from: 'me', text, evidence: 'idea' }
  )
  chat.status = 'needs-you'
  chat.request = {
    kind: 'question',
    text: 'Woran merken wir, dass es funktioniert?',
    options: text === exampleIdea ? [exampleGoal] : []
  }
  s.chats.push(chat)
  first.blank = undefined
}

export function recordGoal(chat: Chat, goal: string) {
  if (!s.first || chat.id !== firstChat || s.first.request) return
  s.first.criterion = goal
  chat.status = 'ready'
  chat.messages.push({
    from: 'agent',
    text: 'Ich habe das Prüfziel in den Entwurf aufgenommen. Du entscheidest, was ich im Studio prüfen soll.'
  })
}

/** Die menschliche Bestätigung legt den Umfang fest. Ein neuer Prüfstand bleibt im selben Prüfgespräch. */
export function sendToStudio() {
  const first = s.first
  const root = chatOf(firstChat)
  if (!first || !root || !first.criterion.trim() || startBlock.value || agentBlock.value || first.request) return
  const last = revision.value
  if (last && last.result !== 'revise') return go('C3', last.chat)
  let test = chatOf(last?.chat)
  if (!test) {
    test = {
      project,
      id: newId('studio'),
      title: 'Im Studio prüfen',
      gist: first.criterion.trim(),
      createdByAgent: true,
      parent: firstChat,
      model: root.model,
      status: 'needs-you',
      provider: root.provider,
      age: 'gerade eben',
      worktree: 'erster-entwurf',
      context: null,
      messages: []
    }
    s.chats.push(test)
  }
  const stand: Revision = {
    number: first.revisions.length + 1,
    goal: first.criterion.trim(),
    agent: assistant.value!.name,
    chat: test.id,
    reading: { saved: [] },
    note: ''
  }
  first.revisions.push(stand)
  const detail = [first.idea, stand.goal].join('\n')
  test.status = 'needs-you'
  test.gist = stand.goal
  test.agentName = stand.agent
  root.messages.push({ from: 'tool', text: 'Prüfziel bestätigt · Stand ' + stand.number, detail: stand.goal })
  test.messages.push(
    { from: 'tool', text: 'Auftrag an ' + stand.agent + ' · Stand ' + stand.number, detail },
    {
      from: 'agent',
      text: demo.value
        ? 'Ich habe das Speichern im Studio vorbereitet. Probiere es aus.'
        : 'Ich habe das Prüfziel übernommen. Was hast du an deinem Entwurf beobachtet?'
    }
  )
  s.mapFocus = test.id
  openEvidence(test.id, 'goal')
}

export function assess(accept: boolean) {
  const stand = revision.value
  const chat = chatOf(stand?.chat)
  if (!stand || !chat || stand.result || s.is.offline || !s.is.canApprove) return
  const example = demo.value && stand.reading.visible?.includes('fluss')
  if (accept && demo.value && !example) return
  const observation = stand.note.trim() || (accept && example ? 'Der Artikel ist nach dem Neuladen noch da.' : '')
  if (!observation) return
  stand.observation = observation
  stand.result = accept ? 'accepted' : 'revise'
  chat.status = 'ready'
  chat.messages.push({
    from: 'me',
    text: (accept ? 'Stand ' + stand.number + ' bestätigt. ' : 'Bitte ändern. ') + observation
  })
  if (!accept) return go('C5', firstChat)
  chat.changedFiles = ['entwurf/pruefziel.md']
  chat.messages.push({ from: 'agent', text: 'Das Prüfziel ist bestätigt. Prüfe den PR vor der Veröffentlichung.' })
}

/** Erst das gemeldete Ergebnis, nie ein lokales Schließen oder eine Prognose, belegt einen Merge. */
export function receiveOutcome(outcome: NonNullable<Pull['outcome']>, pull = firstPull.value) {
  if (
    !pull?.number ||
    pull.project !== s.project ||
    pull.outcome ||
    pull.phase === 'done' ||
    s.is.offline ||
    s.is.noGit ||
    s.is.noBacklog ||
    s.is.noProjects ||
    ((pull === firstPull.value || outcome === 'merged') && pull.phase !== 'review')
  )
    return
  finishStudio(pull)
  pull.question = undefined
  pull.phase = 'done'
  pull.outcome = outcome
  pull.activity = activity(outcome === 'merged' ? mergeLabel(pull) : 'Ohne Merge geschlossen')
  // GitHub meldet nur den PR-Ausgang. Den Stand einer Prüfung und die Haken im Ticket verändert das nicht.
  if (outcome === 'closed') {
    for (const ticket of s.tickets) {
      if (pull.tickets.includes(ticket.id) && ticket.state === 'review') ticket.state = 'open'
    }
  }
}

/** Die Ansicht verwendet nur die freigegebenen Aussagen der zugehörigen Fassung, keinen vollständigen Chatverlauf. */
export function contextFor(pull: Pull) {
  const first = s.first
  const stand = revision.value
  if (
    !first ||
    !stand?.observation ||
    stand.result !== 'accepted' ||
    first.request !== pull.id ||
    !pull.outcome ||
    !s.project ||
    s.project !== pull.project ||
    s.is.noBacklog ||
    s.is.noGit ||
    !pathTo(pull.id).some((one) => one.id === firstChat) ||
    !chatOf(stand.chat)
  )
    return
  const result = pull.outcome === 'merged' ? mergeLabel(pull) + '.' : 'Ohne Merge geschlossen. Umsetzung offen.'
  const rows: ProjectFact[] = [
    { key: 'idea', label: 'Idee', text: first.idea, source: firstChat },
    { key: 'goal', label: 'Prüfziel', text: stand.goal, source: stand.chat, revision: stand.number },
    {
      key: 'observation',
      label: 'Studio · Stand ' + stand.number,
      text: stand.observation,
      source: stand.chat,
      revision: stand.number
    },
    { key: 'outcome', label: 'PR #' + pull.number, text: result, source: pull.id }
  ]
  if (pull.decision)
    rows.push({
      key: 'decision',
      label: 'Antwort an den Autopiloten',
      text: pull.decision.question + ' ' + pull.decision.answer,
      source: pull.id
    })
  return rows
}

/** Verweist auf die Aussage. Das gewöhnliche Öffnen desselben Chats behält seine eigene Lesestelle. */
export function openEvidence(id: string, key: ProjectFact['key']) {
  if (key === 'outcome' || key === 'decision') {
    s.pullTab[id] = 'overview'
    go('B2', id)
  } else go('C3', id)
  here.value.evidence = key
}

export function continueProject(pull: Pull) {
  if (startBlock.value) return say(startBlock.value)
  if (contextFor(pull)) go('C4', pull.id)
}
