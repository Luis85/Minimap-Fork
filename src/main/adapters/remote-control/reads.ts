/** Die lesenden Wege vom Handy: Sessions, Angebote, Pull Requests und der Strom der Änderungen. */
import type { ServerResponse } from 'node:http'
import * as v from 'valibot'
import { idIn, remoteHeaders, remoteItems, remotePaths, type RemoteView } from '../../../shared/remote'
import { MAX_FIND } from '../../../shared/remote/mentions'
import { linkRef } from '../../../shared/sessions/chat-links'
import type { RemoteChat } from '../../ports/remote-control'
import { asking, viewFor } from '../../../shared/remote/device-rights'
import { reply, soon, type RequestScope } from './scope'
import { stream } from './stream'

/** Ob es den Bereich Pull Requests gibt: nur, solange eine Erweiterung sie anbietet. */
const hasPulls = ({ pulls }: RemoteChat) => pulls.available()
/** Ebenso Inbox und Agenten. */
const hasInbox = ({ inbox }: RemoteChat) => inbox.available()

function changes(
  response: ServerResponse,
  id: string,
  { devices, token, finish, chat, allowed, version, served }: RequestScope
) {
  if (id && !v.is(v.pipe(v.string(), v.uuid()), id)) return finish(400)
  response.setHeader(remoteHeaders.page, version)
  response.setHeader(remoteHeaders.device, devices.label(token) ?? '')
  // Die Rechte des Geräts für die Anzeige. Ändern sie sich, endet der Strom und das Handy verbindet sich neu.
  const control = devices.controls(token)
  const start = devices.starts(token)
  response.setHeader(remoteHeaders.control, String(control))
  response.setHeader(remoteHeaders.start, String(start))
  const pulls = hasPulls(chat)
  response.setHeader(remoteHeaders.pulls, String(pulls))
  const inbox = !served && hasInbox(chat)
  response.setHeader(remoteHeaders.inbox, String(inbox))
  response.setHeader(remoteHeaders.served, String(!!served))
  const same = () => hasPulls(chat) === pulls && (served || hasInbox(chat) === inbox)
  const unchanged = () => devices.controls(token) === control && devices.starts(token) === start && same()
  return stream(response, chat, id, { allowed: () => allowed() && unchanged(), onChange: devices.onChange })
}

/** Die Session, wie dieses Gerät sie sehen darf. */
function shownTo(scope: RequestScope, view: RemoteView): RemoteView {
  const { devices, token } = scope
  const shown = viewFor(view, { control: devices.controls(token), start: devices.starts(token) })
  if (scope.served) {
    // Was über die eine Antwort hinaus gilt, nimmt der Server nicht an (`servedDecision`); die Seite bietet es dann nicht an.
    delete shown.allowsAll
    if (shown.requests) shown.requests = shown.requests.map(({ forSession: _, ...request }) => request)
  }
  return shown
}

async function readSession(id: string, scope: RequestScope) {
  const view = await scope.chat.read(id)
  reply(scope, view && shownTo(scope, view))
}

/** Die offenen Projekte oder das Angebot von `project` für eine neue Session: nur mit dem Recht dazu. */
async function readStarts(scope: RequestScope, project?: string) {
  const { chat, allowed, devices, token, finish } = scope
  const { starts } = chat
  if (project === undefined) return reply(scope, await starts.projects())
  if (!devices.starts(token)) return finish(403)
  const offer = await soon(scope, starts.offer(project))
  if (!allowed()) return finish(401)
  if (!devices.starts(token)) return finish(403)
  if (!offer) return finish(202)
  const { value } = offer
  // „Alles erlauben“ bietet der Server niemandem an.
  reply(scope, value && scope.served ? { ...value, providers: asking(value.providers) } : value)
}

/** Die Projekte zur Wahl; die geschlossenen erfährt nur, wer sie auch öffnen darf. */
function readProjects(scope: RequestScope) {
  const known = scope.chat.projects.list()
  reply(scope, scope.devices.starts(scope.token) ? known : known.filter(({ closed }) => !closed))
}

/** Was lange dauern kann: Mit 202 fragt das Handy noch einmal. */
async function readSlowly(scope: RequestScope, work: Promise<unknown>) {
  const answer = await soon(scope, work)
  if (!answer && scope.allowed()) return scope.finish(202)
  reply(scope, answer?.value)
}

/** Was zu einem Draft-PR vorab zu wissen ist: nur mit dem Recht zu starten. */
async function readAhead(scope: RequestScope, work: () => Promise<unknown>) {
  const { devices, token, finish } = scope
  return devices.starts(token) ? readSlowly(scope, work()) : finish(403)
}

/** Die Liste der Sessions; was eine gerade fragt, nennt das Tor nur dem, der antworten darf. */
async function listSessions(scope: RequestScope) {
  reply(scope, await scope.chat.list())
}

/** Die laufenden Sessions eines Pull Requests; ob dort eine beginnen kann, erfährt nur, wer starten darf. */
async function readPullSessions(id: string, scope: RequestScope) {
  const { devices, token, chat } = scope
  const { pulls } = chat
  if (!pulls.available()) return scope.finish(404)
  const answer = await soon(scope, pulls.sessions(id))
  if (!answer && scope.allowed()) return scope.finish(202)
  const shown = answer?.value && pulls.available() ? { ...answer.value } : undefined
  if (shown && !devices.starts(token)) delete shown.startIn
  reply(scope, shown)
}

/** Liest, was eine Erweiterung anbietet; ohne sie, auch wenn sie während des Lesens ausging, gibt es die Adresse nicht. */
async function readOffered(scope: RequestScope, offer: { available(): boolean }, work: () => Promise<unknown>) {
  if (!offer.available()) return scope.finish(404)
  const answer = await soon(scope, work())
  if (!answer && scope.allowed()) return scope.finish(202)
  reply(scope, offer.available() ? answer?.value : undefined)
}

/** `rest`: ab welcher Stelle. */
function readPast(rest: string, scope: RequestScope) {
  if (!/^\d{1,9}$/.test(rest)) return scope.finish(400)
  const { pulls } = scope.chat
  return readOffered(scope, pulls, () => pulls.past(Number(rest)))
}

/** `rest`: Projekt und Agent, wie `agentPath` sie schreibt. */
async function readAgent(rest: string, scope: RequestScope) {
  const [, project, id] = rest.match(/^([0-9a-f-]{36})\/([a-z0-9-]{1,100})$/) ?? []
  if (!project || !id) return scope.finish(400)
  const { agents } = scope.chat
  return readOffered(scope, agents, () => agents.read(project, id))
}

/** `rest`: Session und Eintrag, wie `historyPath` sie schreibt; gelesen wird, was davor steht. */
async function readEarlier(rest: string, scope: RequestScope) {
  const [, id, before] = rest.match(/^([0-9a-f-]{36})\/(\d{1,9})$/) ?? []
  if (!id || !before) return scope.finish(400)
  reply(scope, await scope.chat.earlier(id, Number(before)))
}

/** `rest`: Session, Auftrag und Nummer, wie `imagePath` sie schreibt. */
async function readImage(rest: string, scope: RequestScope) {
  const [, id, turn, index] = rest.match(/^([0-9a-f-]{36})\/([\w-]{1,100})\/(\d)$/) ?? []
  if (!id || !turn || !index) return scope.finish(400)
  return readSlowly(scope, scope.chat.image(id, turn, Number(index)))
}

/**
 * `rest`: worin und was, wie `findPath` es schreibt. Dateinamen und Tickets eines Projekts erfährt nur, wer damit dort auch
 * etwas tun darf: am Chat mit dem Recht zu antworten, sonst mit dem zu starten.
 */
async function readFound(rest: string, scope: RequestScope) {
  const [, kind, id, query = ''] = rest.match(/^(session|project)\/([0-9a-f-]{36})\/([^/]{0,1800})$/) ?? []
  const text = decoded(query)
  if (!id || text.length > MAX_FIND) return scope.finish(400)
  const { devices, token, chat } = scope
  const permitted = () => (kind === 'session' ? devices.controls(token) : devices.starts(token))
  if (!permitted()) return scope.finish(403)
  const answer = await soon(scope, chat.find(kind === 'session' ? { session: id } : { project: id }, text))
  if (!answer && scope.allowed()) return scope.finish(202)
  return permitted() ? reply(scope, answer?.value) : scope.finish(403)
}

/** `rest`: Seite und Ticket, wie `pageTicketPath` sie schreibt. */
async function readTicket(rest: string, scope: RequestScope) {
  const [, page, ticket] = rest.match(/^([\w-]{1,100})\/([a-z0-9][a-z0-9-]*\/\d{1,5})$/) ?? []
  if (!page || !ticket) return scope.finish(400)
  return readSlowly(scope, scope.chat.pages.ticket(page, ticket))
}

/** `rest`: Session, Art und Kennung, wie `linkedPath` sie schreibt. */
async function readLinked(rest: string, scope: RequestScope) {
  const [, session, kind, id] = rest.match(/^([0-9a-f-]{36})\/([a-z-]{1,20})\/([^/]{1,600})$/) ?? []
  const link = v.safeParse(v.object(linkRef), { kind, id: decoded(id ?? '') })
  if (!session || !link.success) return scope.finish(400)
  return readSlowly(scope, scope.chat.abouts.linked(session, link.output))
}
/** Leer, wenn die Adresse falsch geschrieben ist. */
function decoded(part: string): string {
  try {
    return decodeURIComponent(part)
  } catch {
    return ''
  }
}

/** Ein Bericht; eine eigene Seite nennt die Adresse, unter der ihr Rahmen sie für dieses Gerät lädt. */
async function readPage(id: string, { chat, cards, token }: RequestScope) {
  const read = await chat.pages.read(id)
  if (!read || 'reason' in read || !read.drawn) return read
  const { drawn, ...page } = read
  return { ...page, draft: cards.address(token, id, drawn) }
}

async function readItem(url: string, response: ServerResponse, scope: RequestScope) {
  const { chat: chatOf } = scope
  const {
    events,
    chat,
    history,
    about,
    aboutAtOnce,
    offer,
    place: target,
    work,
    pastPulls,
    pull,
    pullAtOnce,
    pullSessions,
    inboxChat,
    agent,
    page,
    pageTicket,
    linked,
    image,
    find
  } = remoteItems
  const topic = idIn(events, url)
  if (topic !== undefined) return changes(response, topic, scope)
  const session = idIn(chat, url)
  if (session !== undefined) return readSession(session, scope)
  const place = idIn(history, url)
  if (place !== undefined) return readEarlier(place, scope)
  const known = idIn(aboutAtOnce, url)
  if (known !== undefined) return reply(scope, await chatOf.abouts.readAtOnce(known))
  const detailed = idIn(about, url)
  if (detailed !== undefined) return readSlowly(scope, chatOf.abouts.read(detailed))
  const project = idIn(offer, url)
  if (project !== undefined) return readStarts(scope, project)
  const published = idIn(target, url)
  if (published !== undefined) return readAhead(scope, () => chatOf.ideas.place(published))
  const changed = idIn(work, url)
  if (changed !== undefined) return readAhead(scope, () => chatOf.works.look(changed))
  const ofPull = idIn(pullSessions, url)
  if (ofPull !== undefined) return readPullSessions(ofPull, scope)
  const thread = idIn(inboxChat, url)
  if (thread !== undefined) return readOffered(scope, scope.chat.inbox, () => scope.chat.inbox.read(thread))
  const profile = idIn(agent, url)
  if (profile !== undefined) return readAgent(profile, scope)
  const report = idIn(page, url)
  if (report !== undefined) return readSlowly(scope, readPage(report, scope))
  const named = idIn(pageTicket, url)
  if (named !== undefined) return readTicket(named, scope)
  const connected = idIn(linked, url)
  if (connected !== undefined) return readLinked(connected, scope)
  const wanted = idIn(find, url)
  if (wanted !== undefined) return readFound(wanted, scope)
  const sent = idIn(image, url)
  if (sent !== undefined) return readImage(sent, scope)
  const past = idIn(pastPulls, url)
  if (past !== undefined) return readPast(past, scope)
  const atOnce = idIn(pullAtOnce, url)
  if (atOnce !== undefined) return readOffered(scope, scope.chat.pulls, () => scope.chat.pulls.readAtOnce(atOnce))
  const id = idIn(pull, url)
  return id === undefined ? scope.finish(404) : readOffered(scope, scope.chat.pulls, () => scope.chat.pulls.read(id))
}

export async function read(url: string, response: ServerResponse, scope: RequestScope) {
  if (url === remotePaths.sessions) return listSessions(scope)
  if (url === remotePaths.groups) return reply(scope, scope.chat.groups.list())
  if (url === remotePaths.projects) return readStarts(scope)
  if (url === remotePaths.switcher) return readProjects(scope)
  if (url === remotePaths.update) return reply(scope, scope.chat.update())
  // Lesen darf das jedes gekoppelte Gerät, wie die Sessions.
  const { pulls, inbox, agents } = scope.chat
  if (url === remotePaths.pulls) return readOffered(scope, pulls, pulls.list)
  if (url === remotePaths.pullFeatures) return readOffered(scope, pulls, pulls.withFeatures)
  if (url === remotePaths.waiting) return readOffered(scope, pulls, pulls.waiting)
  if (url === remotePaths.inbox) return readOffered(scope, inbox, inbox.list)
  if (url === remotePaths.pages) return readSlowly(scope, scope.chat.pages.list())
  if (url === remotePaths.agents) return readOffered(scope, agents, agents.list)
  return readItem(url, response, scope)
}
