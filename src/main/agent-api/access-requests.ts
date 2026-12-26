/**
 * Die offenen Anfragen über alle Ordner, für die Rückfrage im Terminal von `minimap serve` (agenten-zugriff/46, ADR 0059).
 * Jede Anfrage bekommt eine Kennung, die genau für einen Halter, einen Ordner und eine Stufe steht und nie wiederkehrt.
 * Eine Antwort gilt nur, solange diese Anfrage offen ist: Hat das Fenster schon geantwortet, verlangt der Aufrufer
 * inzwischen mehr oder ist sein Token widerrufen, ändert sie nichts (`gone`).
 *
 * Erteilt wird unter denselben Bedingungen wie mit `minimap token grant` (`grantBlockedBy`) und erst, wenn die Zeile im
 * Journal der Erteilungen steht (agenten-zugriff/45). Geht es nicht, ist nichts geändert, und die Anfrage bleibt unter
 * derselben Kennung offen. Ablehnen wirkt immer.
 *
 * Antworten kann nur, wer dieses Objekt hat: der Kern für die Leitung zu seiner CLI (`serve-core.ts`), nie die Tür.
 */
import type { AccessRecord } from '../../shared/agent-api/access'
import { durationFor } from '../../shared/agent-api/access-overview'
import { sameHolder, type AccessHolder } from '../../shared/agent-api/caller'
import { stillOpen, type AccessAnswer, type AccessOutcome, type AskedAccess } from '../../shared/agent-api/core-events'
import type { Disposable } from '../ports/disposable'
import type { AccessRegister, GrantingRegister } from './access-register'
import { holderId } from './access-window'

interface AccessRequestsParts {
  register: Pick<AccessRegister, 'current' | 'grantBlockedBy' | 'onChange'> &
    Pick<GrantingRegister, 'decline' | 'grant'>
  nameOf: (holder: AccessHolder) => string
}

/** Wer die Anfragen zeigt. */
interface RequestWatcher {
  asked(request: AskedAccess): void
  /** Die Anfrage ist nicht mehr offen, ohne dass `answer` sie beantwortet hat. */
  closed(request: number): void
}

const sameRequest = (one: AccessRecord, other: AccessRecord): boolean =>
  one.level === other.level && one.environment === other.environment && sameHolder(one.holder, other.holder)

export function createAccessRequests({ register, nameOf }: AccessRequestsParts) {
  /** Die offenen, die älteste zuerst. */
  const open = new Map<number, AccessRecord>()
  let last = 0
  /** Diese Anfrage beantwortet gerade `answer`; ihr Ausgang sagt, was daraus wurde. */
  let answering: number | undefined
  let watcher: RequestWatcher | undefined

  const askedOf = (request: number, { holder, environment, level }: AccessRecord): AskedAccess => ({
    request,
    holder: { kind: holder.kind, id: holderId(holder), name: nameOf(holder) },
    folder: environment,
    level
  })

  /** Gleicht mit dem Register ab. Es meldet jede Änderung, darum ist eine neue Anfrage nie mit einer alten verwechselt. */
  function sync(): void {
    const pending = register.current().filter(({ state }) => state === 'pending')
    for (const [request, record] of [...open]) {
      if (pending.some((one) => sameRequest(one, record))) continue
      open.delete(request)
      if (request !== answering) watcher?.closed(request)
    }
    for (const record of pending) {
      if ([...open.values()].some((one) => sameRequest(one, record))) continue
      const request = ++last
      open.set(request, record)
      watcher?.asked(askedOf(request, record))
    }
  }

  /** Erteilt die erbetene Stufe oder lehnt sie ab, auf dem Weg `terminal`. */
  function settle({ holder, environment, level }: AccessRecord, answer: AccessAnswer['answer']): AccessOutcome {
    if (answer === 'decline') {
      register.decline(holder, environment, 'terminal')
      return 'declined'
    }
    const blocked = register.grantBlockedBy(holder, environment, level)
    // Verlangt eine offene Anfrage mehr, ist es nicht mehr diese.
    if (blocked) return blocked === 'request-higher' ? 'gone' : blocked
    const granted = register.grant(holder, environment, level, durationFor(level, answer), 'terminal')
    if (!('reason' in granted)) return 'granted'
    // Ohne Client-Token gibt es auch die Anfrage nicht mehr.
    return granted.reason === 'unknown-client' ? 'gone' : granted.reason
  }

  const watching = register.onChange(sync)
  sync()

  return {
    /** Nennt die offenen Anfragen und danach jede Änderung; es gibt nur einen, der zusieht. */
    watch(by: RequestWatcher): void {
      watcher = by
      for (const [request, record] of open) by.asked(askedOf(request, record))
    },

    /** Beantwortet genau diese Anfrage. Ob sie danach noch offen ist, sagt das Register, nicht der Versuch. */
    answer({ request, answer }: AccessAnswer): AccessOutcome {
      sync()
      const record = open.get(request)
      if (!record) return 'gone'
      answering = request
      const outcome = settle(record, answer)
      answering = undefined
      return stillOpen(outcome) && !open.has(request) ? 'gone' : outcome
    },

    dispose(): void {
      watching.dispose()
      watcher = undefined
      open.clear()
    }
  } satisfies Disposable & Record<string, unknown>
}

export type AccessRequests = ReturnType<typeof createAccessRequests>
