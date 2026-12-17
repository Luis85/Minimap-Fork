/**
 * Ein kleiner echter Controller auf dem Buch aus 01 (`book.ts`, `delivery.ts`),
 * nur im Speicher: Er belegt, dass die Nachrichten an der Pipe für Fake und
 * Vertrag dieselbe Form haben. Speicher, Outbox, Gast und Ablauf baut Ticket 04
 * bzw. 06 und 08; `submit` steht hier für die Bestätigung im App-Rahmen.
 *
 * Besitz kommt vor jeder anderen Prüfung: Eine fremde oder unbekannte ID ist
 * `unauthorized`, bevor ein Cursor oder eine Version gelesen wird.
 */
import {
  closeInBook,
  createInBook,
  EMPTY_BOOK,
  ownInteraction,
  reviseInBook,
  storeInteraction
} from '../../shared/interactions/book'
import { nextView, readEvents, waitDeadline, waitStep } from '../../shared/interactions/delivery'
import type { EventId, InteractionId } from '../../shared/interactions/ids'
import type { Interaction, Owner } from '../../shared/interactions/interaction'
import type { InteractionInput, InteractionRequest } from '../../shared/interactions/mcp'
import {
  interactionCapabilities,
  LIST_PAGE_SIZE,
  stateView,
  type ListPage,
  type ResponsePage
} from '../../shared/interactions/mcp-results'
import { refuse, type Refusal } from '../../shared/interactions/reasons'
import { submitResponse, type SubmitReason } from '../../shared/interactions/responses'
import type { InteractionAnswer, InteractionCaller, InteractionController } from '../ports/interaction-controller'

interface BookControllerParts {
  now(): number
  newId(): InteractionId
  newEventId(): EventId
}

const ownerOf = ({ environmentId, principal, sessionId }: InteractionCaller): Owner => ({
  environmentId,
  principal,
  sessionId
})

const answer = (result: object | Refusal): InteractionAnswer => ('reason' in result ? result : { value: result })

/** Wartet auf die nächste Änderung, das Ende der Frist oder den Abbruch, was zuerst kommt. */
function nextChange(watchers: Set<() => void>, ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((done) => {
    const finish = () => {
      clearTimeout(timer)
      watchers.delete(finish)
      signal.removeEventListener('abort', finish)
      done()
    }
    const timer = setTimeout(finish, Math.max(ms, 0))
    watchers.add(finish)
    signal.addEventListener('abort', finish, { once: true })
  })
}

export function createBookController(parts: BookControllerParts) {
  let book = EMPTY_BOOK
  const watchers = new Set<() => void>()
  const changed = () => {
    for (const watcher of [...watchers]) watcher()
  }
  const own = (caller: InteractionCaller, id: InteractionId) => ownInteraction(book, ownerOf(caller), id)

  /**
   * wait_for_response: höchstens `waitMs`. Ein Abbruch endet wie das Ende der
   * Frist mit `pending` und unverändertem Cursor; nichts am Buch ändert sich.
   */
  async function waitFor(
    caller: InteractionCaller,
    id: InteractionId,
    afterSequence: number,
    waitMs: number,
    signal: AbortSignal
  ): Promise<InteractionAnswer> {
    const deadline = waitDeadline(parts.now(), waitMs)
    for (;;) {
      const interaction = own(caller, id)
      if ('reason' in interaction) return interaction
      const now = signal.aborted ? deadline : parts.now()
      const step = waitStep(interaction, afterSequence, { now, deadline })
      if ('reason' in step) return step
      if (step.kind !== 'waiting') return { value: step.view }
      await nextChange(watchers, deadline - now, signal)
    }
  }

  function write(result: { book: typeof book; interaction: Interaction } | Refusal): InteractionAnswer {
    if ('reason' in result) return result
    book = result.book
    changed()
    return { value: stateView(result.interaction) }
  }

  async function create(caller: InteractionCaller, input: InteractionInput<'create_interaction'>, signal: AbortSignal) {
    const created = createInBook(book, ownerOf(caller), input, { now: parts.now(), newId: parts.newId })
    if ('reason' in created) return created
    book = created.book
    changed()
    if (created.waitMs > 0) return waitFor(caller, created.interaction.id, 0, created.waitMs, signal)
    return answer(nextView(created.interaction, 0))
  }

  function responses(caller: InteractionCaller, input: InteractionInput<'get_response'>): InteractionAnswer {
    const interaction = own(caller, input.interactionId)
    if ('reason' in interaction) return interaction
    const page = readEvents(interaction, input.afterSequence, input.ackThrough)
    if ('reason' in page) return page
    if (page.interaction !== interaction) book = storeInteraction(book, page.interaction)
    const result: ResponsePage = {
      interactionId: interaction.id,
      events: page.events,
      cursor: page.cursor,
      acknowledged: page.acknowledged
    }
    return { value: result }
  }

  function state(caller: InteractionCaller, input: InteractionInput<'get_state'>): InteractionAnswer {
    const interaction = own(caller, input.interactionId)
    if ('reason' in interaction) return interaction
    if (input.version !== undefined && input.version !== interaction.version) return refuse('conflict', '/version')
    return { value: stateView(interaction) }
  }

  function list(caller: InteractionCaller, input: InteractionInput<'list_interactions'>): InteractionAnswer {
    const owner = ownerOf(caller)
    const mine = Object.values(book.interactions)
      .filter((interaction) => !('reason' in ownInteraction(book, owner, interaction.id)))
      .filter((interaction) => input.state === undefined || interaction.state === input.state)
      .filter((interaction) => input.cursor === undefined || interaction.id > input.cursor)
      .sort((a, b) => (a.id < b.id ? -1 : 1))
    const page = mine.slice(0, LIST_PAGE_SIZE)
    const last = page.at(-1)
    const result: ListPage = {
      interactions: page.map(stateView),
      ...(mine.length > page.length && last && { next: last.id })
    }
    return { value: result }
  }

  function capabilities(input: InteractionInput<'get_capabilities'>): InteractionAnswer {
    if (input.majorVersion !== undefined && input.majorVersion !== 1) return refuse('unsupported', '/majorVersion')
    return { value: interactionCapabilities() }
  }

  async function call(
    caller: InteractionCaller,
    request: InteractionRequest,
    signal: AbortSignal
  ): Promise<InteractionAnswer> {
    switch (request.tool) {
      case 'get_capabilities':
        return capabilities(request.input)
      case 'create_interaction':
        return create(caller, request.input, signal)
      case 'update_interaction':
        return write(reviseInBook(book, ownerOf(caller), request.input, parts.now()))
      case 'wait_for_response': {
        const { interactionId, afterSequence, waitMs = 0 } = request.input
        return waitFor(caller, interactionId, afterSequence, waitMs, signal)
      }
      case 'get_response':
        return responses(caller, request.input)
      case 'get_state':
        return state(caller, request.input)
      case 'list_interactions':
        return list(caller, request.input)
      case 'close_interaction':
        return write(closeInBook(book, ownerOf(caller), request.input, parts.newEventId()))
    }
  }

  /** Eine bestätigte Antwort aus dem App-Rahmen; weckt wartende Aufrufe. */
  function submit(id: InteractionId, raw: unknown): InteractionAnswer | Refusal<SubmitReason | 'unauthorized'> {
    const interaction = book.interactions[id]
    if (!interaction) return refuse('unauthorized', '/interactionId')
    const submitted = submitResponse(interaction, raw, parts.now())
    if ('reason' in submitted) return submitted
    book = storeInteraction(book, submitted.interaction)
    if (!submitted.repeated) changed()
    return { value: submitted.event }
  }

  const controller: InteractionController & {
    submit: typeof submit
    book(): typeof book
  } = { call, submit, book: () => book }
  return controller
}
