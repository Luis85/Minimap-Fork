/**
 * Die benannten Client-Tokens fremder Clients (agenten-zugriff/15, Q3): anlegen mit Name und Umgebung, auflisten,
 * widerrufen. Gespeichert wird nur der Hash (Port `ClientTokenFile`, 0600); den Klartext gibt `create` genau einmal
 * zurück. Erkannt wird ein Token synchron aus der Liste im Speicher, die `load` beim Start einmal liest; bis dahin
 * erkennt sie keines.
 *
 * Anlegen und Widerrufen gehen nur aus der Oberfläche, als Operationen, die nur der Mensch auslöst (`client-tokens.*`,
 * agenten-zugriff/44), oder mit `minimap token` am Terminal (`token-desk.ts`, ADR 0059). Ein Widerruf nimmt das Token sofort aus dem Speicher
 * und beendet jeden Zugriff des Clients (`endAllOf` des Registers), auch seine offenen Ströme (agenten-zugriff/38);
 * erst danach schreibt er die Liste.
 *
 * Beides steht im Journal der Erteilungen (`journal`, agenten-zugriff/45), mit Name und Ordner, nie mit Token, Hash oder
 * gekürzter Form. Ohne Zeile entsteht kein Token; ein Widerruf wirkt immer.
 */
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'
import * as v from 'valibot'
import { clientIdSchema, holderKey, type AccessHolder, type ClientId } from '../../shared/agent-api/caller'
import {
  CLIENT_TOKEN_PATTERN,
  clientTokenNameSchema,
  clientTokenOf,
  shortToken
} from '../../shared/agent-api/caller-tokens'
import type { GrantWay } from '../../shared/agent-api/grant-journal'
import type { AbsolutePath } from '../../shared/brands'
import type { ClientTokenFile, StoredClientToken } from '../ports/client-tokens'
import type { Logger } from '../ports/logger'
import { withCode } from '../ports/write-failure'
import type { GrantJournal } from './grant-journal'

/** Ein Client-Token, wie die Oberfläche es zeigt: ohne Hash, ohne Token, nur gekürzt. */
export type ClientTokenEntry = Omit<StoredClientToken, 'hash'>

/** Warum Anlegen oder Widerrufen nicht ging; eine geschlossene Menge. */
type ClientTokenReason = 'invalid-name' | 'not-loaded' | 'unknown-client' | 'write-failed'
/** Anlegen scheitert auch am Journal der Erteilungen (`not-recorded`). */
type CreateReason = ClientTokenReason | 'not-recorded'

interface ClientTokenParts {
  file: ClientTokenFile
  /** Beendet alles eines Halters in jeder Umgebung (`AccessRegister.endAllOf`). */
  endAllOf: (holder: AccessHolder) => void
  /** Das Journal der Erteilungen; ohne wird nichts eingetragen. */
  journal?: Pick<GrantJournal, 'give' | 'take'> | undefined
  now: () => number
  /** Warum die Datei sich nicht schreiben ließ, nur mit dem Fehlercode des Systems. */
  log?: Pick<Logger, 'error'> | undefined
  /** 32 Zufallsbytes base64url für das Token; im Test fest. */
  random?: () => string
  /** Die Kennung eines neuen Clients; zufällig, nie aus dem Namen. */
  newClientId?: () => string
}

const hashOf = (token: string): string => createHash('sha256').update(token, 'utf8').digest('hex')

/** Um welches Token es geht, für das Journal. */
const about = ({ clientId, environment }: StoredClientToken, way: GrantWay | undefined) => ({
  holder: holderKey({ kind: 'client', clientId }),
  environment,
  way
})

const withoutHash = ({ hash: _hash, ...entry }: StoredClientToken): ClientTokenEntry => entry

export function createClientTokens(parts: ClientTokenParts) {
  const random = parts.random ?? (() => randomBytes(32).toString('base64url'))
  const newClientId = parts.newClientId ?? (() => randomBytes(12).toString('base64url'))
  let entries: StoredClientToken[] | undefined
  let unreadable = false
  /** Widerrufen, aber noch in der Datei: Ihr Schreiben scheiterte. Das nächste gelungene nimmt sie mit. */
  const unsaved = new Map<ClientId, StoredClientToken>()
  /**
   * Schreibt der Reihe nach, und jedes Schreiben nimmt die Liste, wie sie in dem Moment im Speicher steht, mit dem
   * Neuen dazu: Ein Widerruf, der während eines Anlegens kommt, geht so nicht verloren, und zwei Anlegen auch nicht.
   */
  let writing: Promise<unknown> = Promise.resolve()

  function persist(added?: StoredClientToken): Promise<{ ok: true } | { reason: 'write-failed' }> {
    const written = writing.then(async () => {
      const gone = [...unsaved.keys()]
      const result = await parts.file.write([...(entries ?? []), ...(added ? [added] : [])])
      if ('reason' in result) {
        parts.log?.error('agent-api.client-tokens', withCode('write-failed', result))
        return { reason: 'write-failed' } as const
      }
      for (const clientId of gone) unsaved.delete(clientId)
      if (added) entries = [...(entries ?? []), added]
      return result
    })
    writing = written
    return written
  }

  return {
    /** Liest die Liste einmal; eine unlesbare Datei lässt die Tokens ungültig, bis sie lesbar ist. */
    async load(): Promise<{ ok: true } | { reason: 'unreadable' }> {
      const read = await parts.file.read()
      unreadable = 'reason' in read
      if ('reason' in read) return read
      entries = [...read]
      return { ok: true }
    },

    /** Legt ein Token an; der Klartext kommt nur hier, einmal. */
    async create(
      name: string,
      environment: AbsolutePath,
      way?: GrantWay
    ): Promise<{ token: string; entry: ClientTokenEntry } | { reason: CreateReason }> {
      if (!entries) return { reason: 'not-loaded' }
      const checkedName = v.safeParse(clientTokenNameSchema, name)
      const clientId = v.safeParse(clientIdSchema, newClientId())
      if (!checkedName.success) return { reason: 'invalid-name' }
      if (!clientId.success) return { reason: 'write-failed' }
      const token = clientTokenOf(random())
      const stored: StoredClientToken = {
        clientId: clientId.output,
        name: checkedName.output,
        environment,
        hash: hashOf(token),
        hint: shortToken(token),
        createdAt: parts.now()
      }
      const recorded = parts.journal?.give({ kind: 'token-created', ...about(stored, way), name: stored.name })
      if (recorded && 'reason' in recorded) return recorded
      const written = await persist(stored)
      if ('reason' in written) {
        parts.journal?.take({ kind: 'token-revoked', ...about(stored, way) })
        return written
      }
      return { token, entry: withoutHash(stored) }
    },

    /** Die Liste ließ sich nicht lesen: Kein Token gilt, und `list` ist leer, ohne dass es keine gäbe (app-rahmen/143). */
    unreadable: (): boolean => unreadable,

    /** Alle Tokens für die Oberfläche, ohne Hash. */
    list(): ClientTokenEntry[] {
      return (entries ?? []).map(withoutHash)
    },

    /**
     * Widerruft ein Token: ab sofort ungültig, im Speicher sofort, jeder Zugriff des Clients endet. Scheitert das
     * Schreiben (`write-failed`), bleibt es in diesem Lauf widerrufen; das nächste Schreiben nimmt es mit, auch ein
     * zweiter Widerruf derselben Kennung (M2-12).
     */
    async revoke(clientId: ClientId, way?: GrantWay): Promise<{ ok: true } | { reason: ClientTokenReason }> {
      if (!entries) return { reason: 'not-loaded' }
      const entry = entries.find((one) => one.clientId === clientId)
      if (!entry) return unsaved.has(clientId) ? persist() : { reason: 'unknown-client' }
      entries = entries.filter((one) => one !== entry)
      unsaved.set(clientId, entry)
      parts.endAllOf({ kind: 'client', clientId })
      parts.journal?.take({ kind: 'token-revoked', ...about(entry, way) })
      return persist()
    },

    /** Das widerrufene Token, dessen Widerruf noch nicht gespeichert ist. */
    unsavedRevocation(clientId: ClientId): ClientTokenEntry | undefined {
      const entry = unsaved.get(clientId)
      return entry && withoutHash(entry)
    },

    /** Der Eintrag zu einem gültigen Token; ein widerrufenes, fremdes oder falsch geformtes ergibt nichts. */
    recognize(token: string): ClientTokenEntry | undefined {
      if (!entries || !CLIENT_TOKEN_PATTERN.test(token)) return undefined
      const hash = Buffer.from(hashOf(token), 'hex')
      const found = entries.find((entry) => sameHash(entry.hash, hash))
      return found && withoutHash(found)
    }
  }
}

export type ClientTokens = ReturnType<typeof createClientTokens>

type NamingWay<Change extends (...given: never[]) => unknown> = (
  ...given: Required<Parameters<Change>>
) => ReturnType<Change>

/** Die Client-Tokens für die, die sie verwalten: Jeder nennt den Weg, wie bei `GrantingRegister` (agenten-zugriff/45). */
export interface ManagedClientTokens extends Pick<ClientTokens, 'list' | 'unreadable' | 'unsavedRevocation'> {
  create: NamingWay<ClientTokens['create']>
  revoke: NamingWay<ClientTokens['revoke']>
}

/** Vergleicht Hashes in fester Zeit, damit die Dauer des Vergleichs nichts über den gespeicherten Hash verrät. */
function sameHash(stored: string, hash: Buffer): boolean {
  const other = Buffer.from(stored, 'hex')
  return other.length === hash.length && timingSafeEqual(other, hash)
}
