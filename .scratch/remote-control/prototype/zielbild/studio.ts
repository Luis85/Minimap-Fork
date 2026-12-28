/** Spielregeln am PR. Eine Änderung ist ein Auftrag an die Session des Artefakts.
 * Abnahme, Planung und Umsetzung bleiben drei getrennte Entscheidungen. */
import { computed } from 'vue'
import { activity, providerFor, type Chat, type Pull, type Ticket } from './data'
import { inPreview } from './edition-file'
import { views } from './map'
import { back, chatOf, go, here, inProject, newId, pullName, pullOf, reply, s, say, startAccess, visiblePull } from './store'
import {
  design,
  latest,
  working,
  jobName,
  edition,
  type Assignment,
  type Delivery,
  amend,
  replay,
  type StudioJob,
  type Anchor,
  type Page,
  type TrialNote,
  type Feedback,
  type Edition,
  type Presentation,
  displayed,
  changedFields
} from './studio-model'

export const pageLabel = (page: Page) => (page === 'R0' ? 'Einrichtung' : views[page].name)
export const locate = (point: Anchor) =>
  [point.page + ' · ' + pageLabel(point.page), point.flow, point.step && 'Schritt ' + point.step].filter(Boolean).join(' · ')
export const activeAgents = computed(() => s.agents.filter((agent) => agent.approved))
export function beforeWork(pull: Pull, approve = false) {
  if (s.is.offline) return 'Getrennt. Dein Entwurf bleibt hier.'
  if (s.is.noProjects || !inProject(pull) || !visiblePull(pull)) return 'Dieses Projekt ist nicht mehr verfügbar.'
  if (s.is.noGit) return 'Git ist für dieses Projekt nicht verfügbar.'
  if (pull.phase === 'done') return 'Der PR ist abgeschlossen. Die Fassungen bleiben zum Lesen erhalten.'
  if (pull.blocker) return 'Dieser PR ' + pull.blocker + '.'
  if (pull.phase === 'autopilot' || pull.question) return 'Der Autopilot arbeitet an diesem PR.'
  if (approve ? !s.is.canApprove : !s.is.canStart)
    return approve ? 'Erlaube am Rechner „Freigaben und Terminaleingaben“.' : 'Erlaube am Rechner „Sessions starten“.'
  if (pull.studio && working(pull.studio)) return 'In diesem Entwurf läuft noch ein Auftrag.'
}
export function attach(pull: Pull, purpose: string) {
  if (pull.studio || !purpose.trim() || beforeWork(pull)) return
  pull.studio = design(purpose.trim())
  pull.activity = activity('Clickdummy angelegt · Fassung 1')
}

export function preview(pull: Pull, page: Page, number?: number, flow?: string, readOnly = false) {
  if (inPreview) return say('Du siehst schon die Vorschau. Über den Kopf kommst du zurück.')
  const book = pull.studio
  if (!book || !edition(book, number) || !visiblePull(pull) || !inProject(pull)) return
  go('B9', pull.id)
  here.value.preview = { page, readOnly, version: number ?? latest(book).number, ...(flow ? { flow } : {}) }
  return here.value.preview
}

/** Ein Einstieg pro PR. In der Karte ist jede Session ein eigener Nachfolger. */
export function sessionFor(pull: Pull, title: string, agent: string, parent?: string) {
  const item: Chat = {
    id: newId('chat'),
    project: pull.project,
    title,
    gist: pull.gist,
    status: 'ready',
    provider: providerFor(s.defaults.model),
    age: 'gerade eben',
    parent: parent ?? pull.id,
    pull: pull.id,
    access: startAccess(),
    agentName: agent,
    model: s.defaults.model,
    context: null,
    messages: []
  }
  s.chats.unshift(item)
  return s.chats[0]!
}
export function authorFor(book: Delivery) {
  const author = chatOf(book.author)
  return author && !author.archived && author.status !== 'ended' ? author : undefined
}

export const hasRevision = (p: Pull, ticket: Ticket) =>
  ticket.source?.pull === p.id && !!p.studio && edition(p.studio, ticket.source.version)?.decision === 'accepted'

export function openPlan(pull: Pull, number: number) {
  if (
    !pull.studio ||
    edition(pull.studio, number)?.decision !== 'accepted' ||
    pull.phase === 'done' ||
    !visiblePull(pull) ||
    !inProject(pull)
  )
    return
  go('B8', pull.id, 'plan')
  here.value.basis = number
}

export function whyWait(pull: Pull, task: Assignment) {
  const problem = beforeWork(pull)
  if (problem) return problem
  const book = pull.studio
  if (!book || !task.order.trim()) return 'Es fehlt noch der Auftrag.'
  const agent = activeAgents.value.find((a) => a.id === task.agent)
  if (!agent) return 'Wähle einen freigegebenen Agenten.'
  if (task.kind === 'plan' && !agent.abilities.includes('Tickets schreiben'))
    return 'Wähle einen Agenten, der Tickets schreiben darf.'
  if (task.kind === 'implementation' && !agent.abilities.includes('Dateien ändern'))
    return 'Wähle einen Agenten, der Dateien ändern darf.'
  if (s.defaults.access === 'Nur lesen') return 'Mit „Nur lesen“ kann der Agent keine Änderungen vornehmen.'
  const source = edition(book, task.version)
  if (!source || (task.kind === 'design' && latest(book) !== source)) return 'Grundlage geändert. Prüfe die neue Fassung.'
  if (task.kind === 'design') {
    const author = authorFor(book)
    if (author && task.agent !== book.agent && activeAgents.value.some((one) => one.id === book.agent))
      return 'Prüfe zuerst die Session des Clickdummys.'
    if (author && (author.status !== 'ready' || author.request)) return 'Öffne zuerst die Session des Clickdummys.'
    if (!task.feedback || !task.feedback.proposal.trim()) return 'Beschreibe die gewünschte Änderung.'
  } else {
    if (source.decision !== 'accepted') return 'Die Umsetzung setzt eine abgenommene Fassung voraus.'
    if (task.kind === 'plan') {
      if (!task.plan?.title.trim() || !task.plan.test.trim()) return 'Titel und Prüfziel fehlen noch.'
      if (s.tickets.some((item) => hasRevision(pull, item) && item.source?.version === task.version))
        return 'Zu dieser Fassung gibt es bereits ein Umsetzungsticket.'
    } else {
      const item = s.tickets.find((t) => t.id === task.ticket && hasRevision(pull, t))
      if (!item || item.source?.version !== task.version || item.state !== 'open')
        return 'Prüfe zuerst den Status und die Grundlage des Tickets.'
      if (item.blocker?.trim()) return 'Dieses Ticket wartet noch auf ' + item.blocker + '.'
    }
  }
}

function applyResult(book: Delivery, job: StudioJob, pull: Pull, tickets: Ticket[]) {
  if (job.state !== 'running') return
  const source = edition(book, job.version)
  if (!source || (job.kind === 'design' && latest(book) !== source)) {
    job.state = 'interrupted'
    pull.activity = activity('Grundlage geändert · Auftrag prüfen')
    return
  }
  job.state = 'ready'
  if (job.kind === 'design' && job.feedback) {
    const feedback = job.feedback
    const next = amend(source, feedback)
    book.editions.push(next)
    book.last = feedback.page
    book.lastFlow = replay(next)
    const key = draftKey(job.version, feedback, feedback.fromApp?.id)
    const draft = book.drafts[key]
    // Ein zurückgestellter Auftrag kann erst nach weiteren Eingaben eintreffen.
    if (
      draft &&
      draft.observed.trim() === feedback.observed &&
      draft.proposal.trim() === feedback.proposal &&
      draft.justStep === feedback.justStep &&
      !Object.keys(
        changedFields(feedback.change, {
          ...draft.change,
          heading: draft.change.heading.trim(),
          hint: draft.change.hint.trim()
        })
      ).length
    )
      delete book.drafts[key]
    pull.activity = activity(feedback.page + ' · Fassung ' + next.number + ' zur Prüfung')
  } else if (job.kind === 'plan' && job.plan) {
    const id = newId('umsetzung')
    tickets.push({
      id,
      title: job.plan.title.trim(),
      criteria: [{ text: job.plan.test.trim(), met: false }],
      state: 'open',
      source: { pull: pull.id, version: source.number, chat: job.chat, notes: [] }
    })
    delete book.plans[source.number]
    job.ticket = id
    pull.tickets.push(id)
    pull.activity = activity('Umsetzung geplant · Fassung ' + source.number)
  } else {
    const ticket = tickets.find((t) => t.id === job.ticket)
    if (!ticket || ticket.state !== 'building') return
    ticket.state = 'review'
    pull.activity = activity('Umsetzung zur Prüfung · Fassung ' + source.number)
  }
  if (job.kind === 'implementation' && !pull.outcome && pull.phase === 'open') pull.phase = 'review'
}

export function submit(pull: Pull, task: Assignment) {
  const book = pull.studio
  const reason = whyWait(pull, task)
  if (reason || !book) return say(reason ?? 'Der Clickdummy fehlt.')
  const agent = activeAgents.value.find((one) => one.id === task.agent)!
  const ticket = s.tickets.find((t) => t.id === task.ticket)
  const chat =
    (task.kind === 'design' && book.agent === agent.id && authorFor(book)) ||
    sessionFor(
      pull,
      task.kind === 'design' ? 'Clickdummy überarbeiten' : task.kind === 'plan' ? 'Umsetzung planen' : ticket!.title,
      agent.name,
      task.kind === 'implementation' ? ticket?.source?.chat : book.author
    )
  if (task.kind === 'design') {
    book.author = chat.id
    book.agent = agent.id
    chat.agentName = agent.name
  }
  if (task.kind === 'implementation' && ticket) ticket.state = 'building'
  const snapshot: Assignment = JSON.parse(JSON.stringify(task))
  book.jobs.push({ ...snapshot, state: 'running', chat: chat.id })
  const job = book.jobs.at(-1)!
  const tickets = s.tickets
  chat.gist = job.order
  chat.messages.push({ from: 'me', text: job.order })
  pull.activity = activity(jobName[job.kind] + ' läuft · ' + agent.name)
  const answer =
    job.kind === 'design'
      ? 'Ich habe nur ' +
        (job.feedback!.justStep ? locate(job.feedback!) : job.feedback!.page) +
        ' geändert. Prüfe Fassung ' +
        (job.version + 1) +
        '.'
      : job.kind === 'plan'
        ? 'Das Ticket ist vorbereitet. Prüfe den Auftrag, bevor du die Umsetzung startest.'
        : 'Die Umsetzung liegt zur Prüfung bereit. Probiere sie im Beispiel aus. Ein Testergebnis steht noch aus.'
  reply(chat, answer, () => applyResult(book, job, pull, tickets))
  if (here.value.view === 'B9') s.way.pop()
  go('C3', chat.id)
}

export function stopStudio(chat: Chat) {
  const pull = pullOf(chat.pull)
  const job = pull?.studio && working(pull.studio)
  if (!pull || !job || job.chat !== chat.id) return
  job.state = 'interrupted'
  const ticket = s.tickets.find((t) => t.id === job.ticket)
  if (job.kind === 'implementation' && ticket) ticket.state = 'open'
  pull.activity = activity(jobName[job.kind] + ' unterbrochen')
}

/** Eine Abschlussmeldung vom Rechner kann während des Auftrags eintreffen.
 * Die fertigen Fassungen bleiben nachlesbar. Eine verspätete Antwort ändert sie nicht. */
export function finishStudio(pull: Pull) {
  const job = pull.studio && working(pull.studio)
  if (!job) return
  const chat = s.chats.find((one) => one.id === job.chat)
  if (!chat) {
    job.state = 'interrupted'
    return
  }
  stopStudio(chat)
  chat.status = 'ready'
  chat.messages.push({ from: 'tool', text: 'Auftrag unterbrochen', detail: 'Der PR ist abgeschlossen.' })
}

export const draftKey = (n: number, point: Anchor, note?: string) => [n, point.page, point.flow, point.step, note].join('/')
/** Die Zusammenfassung eines Auftrags, die Prüfung und das Ticket nennen dieselben Änderungen.
 * Auch das Zurücksetzen eines Feldes ist eine ausdrückliche Anweisung. */
export function differences(before: Presentation, after: Presentation) {
  const fields: [string, string, string][] = []
  const filter = (value?: boolean) => (value ? 'Nur „Braucht dich“' : 'Alle Chats')
  const jump = (value: Presentation['next']) => (value ? pageLabel(value) : 'Kein zusätzlicher Weg')
  if (before.heading !== after.heading)
    fields.push(['Überschrift', before.heading || 'Titel der App', after.heading || 'Titel der App'])
  if (before.hint !== after.hint) fields.push(['Hinweis', before.hint || 'Ohne Hinweis', after.hint || 'Ohne Hinweis'])
  if (before.next !== after.next) fields.push(['Direkter Weg', jump(before.next), jump(after.next)])
  if (!!before.questions !== !!after.questions) fields.push(['Beim Öffnen', filter(before.questions), filter(after.questions)])
  return fields
}
export function changes(book: Delivery, one: Edition) {
  const request = one.feedback
  const previous = book.editions[book.editions.indexOf(one) - 1]
  return request && previous ? differences(displayed(previous, request, request.justStep), request.change) : []
}
export function editOrder(pull: Pull, version: number, feedback: Feedback) {
  const base = pull.studio && edition(pull.studio, version)
  const fields = base ? differences(displayed(base, feedback, feedback.justStep), feedback.change) : []
  return [
    pullName(pull) + ' · Clickdummy · Fassung ' + version,
    locate(feedback),
    feedback.flow && (feedback.justStep ? 'Nur dieser Schritt' : 'Ganze Seite'),
    feedback.fromApp &&
      'Rückmeldung zum App-Beispiel · Fassung ' + feedback.fromApp.version + ' · ' + feedback.fromApp.width + ' px',
    feedback.observed.trim() && 'Beobachtung · ' + feedback.observed.trim(),
    'Änderungswunsch · ' + feedback.proposal.trim(),
    ...fields.map(([label, , now]) => label + ' · ' + now)
  ]
    .filter(Boolean)
    .join('\n')
}

export function decide(pull: Pull, number: number, accept: boolean, comment: string) {
  const book = pull.studio
  if (!book || beforeWork(pull, true)) return
  const item = latest(book)
  if (item.decision || item.number !== number || !item.seen || (item.feedback && item.seen !== item.feedback.page)) return
  if (!accept && !comment.trim()) return
  item.decision = accept ? 'accepted' : 'revise'
  item.comment = comment.trim()
  if (accept) book.accepted = number
  delete item.review
  const decision = 'Fassung ' + number + (accept ? ' abgenommen' : ' · Änderung gewünscht')
  pull.activity = activity(decision)
  authorFor(book)?.messages.push({ from: 'me', text: [decision, item.comment].filter(Boolean).join('\n') })
}

/** B6 prüft eine feste Lieferung. Die Prüfhilfe, die Abnahme und ein CI-Lauf sind davon unabhängig. */
export function canTest(pull: Pull, ticket: Ticket) {
  return (
    ticket.state === 'review' &&
    hasRevision(pull, ticket) &&
    pull.studio?.jobs.some((job) => job.kind === 'implementation' && job.ticket === ticket.id && job.state === 'ready')
  )
}
export function tryApp(pull: Pull, ticket: Ticket) {
  if (!ticket.source || !pull.studio || !canTest(pull, ticket)) return
  const basis = edition(pull.studio, ticket.source.version)!
  const opened = preview(pull, basis.feedback?.page ?? basis.seen ?? 'C1', basis.number, replay(basis), true)
  if (opened) opened.trial = ticket.id
}
export function noteAt(pull: Pull, ticket: Ticket, point: Anchor, width: number) {
  const basis = ticket.source
  if (!basis || !canTest(pull, ticket) || here.value.preview?.trial !== ticket.id || here.value.preview.version !== basis.version)
    return
  basis.draft ??= { ...point, id: newId('notiz'), width, observed: '', proposal: '' }
  return basis.draft
}
export function recordTrial(pull: Pull, ticket: Ticket) {
  const basis = ticket.source
  const note = basis?.draft
  if (
    !basis ||
    !note?.observed.trim() ||
    !canTest(pull, ticket) ||
    here.value.preview?.trial !== ticket.id ||
    here.value.preview.version !== basis.version ||
    !visiblePull(pull) ||
    !inProject(pull)
  )
    return
  basis.notes.unshift({ ...note, observed: note.observed.trim(), proposal: note.proposal.trim() })
  delete basis.draft
  back()
  if (here.value.view === 'B6' && here.value.id === ticket.id) here.value.evidence = 'observation'
}
export function useReport(pull: Pull, ticket: Ticket, note: TrialNote) {
  if (!ticket.source?.notes.includes(note) || !hasRevision(pull, ticket) || pull.phase === 'done') return
  const opened = preview(pull, note.page, undefined, note.flow)
  if (opened) opened.report = note.id
}
export function reportFor(pull: Pull, id?: string) {
  if (!id) return
  for (const ticket of s.tickets) {
    if (!ticket.source || !hasRevision(pull, ticket)) continue
    const note = ticket.source.notes.find((n) => n.id === id)
    if (note) return { note, version: ticket.source.version }
  }
}
