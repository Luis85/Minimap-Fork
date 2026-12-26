/**
 * Die offenen Anfragen über alle Ordner, für die Rückfrage im Terminal von `minimap serve` (agenten-zugriff/46, ADR 0059).
 * Jede Anfrage bekommt eine Kennung, die genau für einen Halter, einen Ordner und eine Stufe steht und nie wiederkehrt.
 * Eine Antwort gilt nur, solange diese Anfrage offen ist: Hat das Fenster schon geantwortet, verlangt der Aufrufer
 * inzwischen mehr oder ist sein Token widerrufen, ändert sie nichts (`gone`).
 *
 * Antworten kann nur, wer dieses Objekt hat: der Kern für die Leitung zu seiner CLI (`serve-core.ts`), nie die Tür.
 */
import type { AccessRecord } from '../../shared/agent-api/access'
import { durationFor } from '../../shared/agent-api/access-overview'
import { sameHolder, type AccessHolder } from '../../shared/agent-api/caller'
import type { AccessAnswer, AccessOutcome, AskedAccess } from '../../shared/agent-api/core-events'
import type { Disposable } from '../ports/disposable'
import type { AccessRegister } from './access-register'
import { holderId } from './access-window'

interface AccessRequestsParts {
  register: Pick<AccessRegister, 'current' | 'decline' | 'grant' | 'onChange'>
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
      watcher?.closed(request)
    }
    for (const record of pending) {
      if ([...open.values()].some((one) => sameRequest(one, record))) continue
      const request = ++last
      open.set(request, record)
      watcher?.asked(askedOf(request, record))
    }
  }

  const watching = register.onChange(sync)
  sync()

  return {
    /** Nennt die offenen Anfragen und danach jede Änderung; es gibt nur einen, der zusieht. */
    watch(by: RequestWatcher): void {
      watcher = by
      for (const [request, record] of open) by.asked(askedOf(request, record))
    },

    /** Beantwortet genau diese Anfrage, mit derselben Wirkung wie die Karte im Fenster. */
    answer({ request, answer }: AccessAnswer): AccessOutcome {
      sync()
      const record = open.get(request)
      if (!record) return 'gone'
      // Zuerst: Sonst meldete `sync` sie dem, der gerade antwortet, noch als erledigt.
      open.delete(request)
      const { holder, environment, level } = record
      if (answer === 'decline') {
        register.decline(holder, environment)
        return 'declined'
      }
      const outcome = register.grant(holder, environment, level, durationFor(level, answer))
      return 'reason' in outcome ? 'gone' : 'granted'
    },

    dispose(): void {
      watching.dispose()
      watcher = undefined
      open.clear()
    }
  } satisfies Disposable & Record<string, unknown>
}

export type AccessRequests = ReturnType<typeof createAccessRequests>
