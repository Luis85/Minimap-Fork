/**
 * Wer Zugriff hat und wer ihn bekommt: `access.journal` (agenten-zugriff/45), `access.grant`, `access.pre-grant` und
 * `client-tokens.*` (agenten-zugriff/44). Alle löst nur der Mensch am Fenster aus; jeden anderen Aufrufer weist das Tor mit
 * `human-only` ab, bevor es einen Handler fragt. Darum steht hier auch der Weg im Journal der Erteilungen fest: das Fenster.
 *
 * Die Umgebung ist immer das geprüfte Ziel, also die des Fensters. Entschieden wird im Register und in den Client-Tokens.
 */
import type { GrantLevel } from '../../../shared/agent-api/access'
import type {
  ActivationPreview,
  activateAgent,
  previewActivation,
  revokeActivation
} from '../../../shared/agent-api/operations/agent-activation'
import { isOwner, type Caller, type Owner } from '../../../shared/agent-api/caller'
import type {
  accessGrant,
  accessPreGrant,
  clientTokensCreate,
  clientTokensRevoke
} from '../../../shared/agent-api/operations/decide-who-has-access'
import type { accessJournal } from '../../../shared/agent-api/operations/see-who-has-access'
import type { PathPlatform } from '../../../shared/path-containment'
import type { GrantingRegister } from '../access-register'
import type { WindowAccessService } from '../access-window'
import type { ManagedClientTokens } from '../callers-client-tokens'
import { clientTokenRowOf, clientTokenRowsIn } from '../client-token-rows'
import { callerScope, type OperationHandler } from '../gate'
import type { GrantJournal } from '../grant-journal'

type Refusal = { reason: 'not-recorded' | 'not-saved' }
type Changed = { ok: true } | Refusal

export interface AccessHandlerParts {
  activations?:
    | {
        preview(caller: Owner, id: string): Promise<ActivationPreview | undefined>
        activate(
          caller: Owner,
          id: string,
          revision: string,
          level: GrantLevel
        ): Promise<Changed | { reason: 'profile-changed' }>
        revoke(caller: Owner, id: string): Changed
      }
    | undefined
  /** Das Journal der Erteilungen; ohne antwortet `access.journal` mit `journal-unreadable`. */
  grants?: Pick<GrantJournal, 'page'> | undefined
  /** Erteilen und Vorab-Erteilen; ohne scheitert beides (`operation-failed`). */
  granting?: (Pick<WindowAccessService, 'grant'> & Pick<GrantingRegister, 'preGrant'>) | undefined
  /** Die Client-Tokens und wie ihre Ordner verglichen werden; ohne antworten sie `not-loaded`. */
  clientTokens?: { tokens: Pick<ManagedClientTokens, 'create' | 'list' | 'revoke'>; platform: PathPlatform } | undefined
}

const notYours = { reason: 'no-access' } as const
const failed = { reason: 'operation-failed' } as const
const notLoaded = { reason: 'not-loaded' } as const
const writeFailed = { reason: 'write-failed' } as const
const done = { ok: true, value: {} } as const

type NotCreated = Extract<Awaited<ReturnType<ManagedClientTokens['create']>>, { reason: unknown }>['reason']

/** Ein Journal, das sich nicht schreiben lässt, heißt am Fenster „Nicht gespeichert“ (agenten-zugriff/45). */
const createRefusal = (reason: NotCreated) =>
  reason === 'unknown-client' || reason === 'not-recorded' ? writeFailed.reason : reason

/** Der Mensch ist nur das Fenster; auch eine Erweiterung hat keinen Halter. */
const isHuman = (caller: Caller): caller is Owner => isOwner(caller)

export function accessHandlers({ grants, granting, clientTokens, activations }: AccessHandlerParts) {
  // Das Journal nennt jeden Ordner und jeden Client: Es prüft den Menschen seit agenten-zugriff/45 auch selbst.
  const journal: OperationHandler<typeof accessJournal> = {
    scope: async (request) => (isHuman(request.caller) ? callerScope(request) : notYours),
    async run({ caller, input: { before, limit, everyFolder } }) {
      if (!isHuman(caller)) return notYours
      const environment = everyFolder ? undefined : caller.environment
      const page = grants?.page({ before, limit, environment }) ?? ({ reason: 'journal-unreadable' } as const)
      return 'reason' in page ? page : { ok: true, value: page }
    }
  }

  const grant: OperationHandler<typeof accessGrant> = {
    scope: callerScope,
    async run({ scope: { environment }, input }) {
      const granted = granting?.grant(environment, input) ?? failed
      if (!('reason' in granted)) return done
      return granted.reason === 'no-environment' ? failed : { reason: granted.reason }
    }
  }

  const preGrant: OperationHandler<typeof accessPreGrant> = {
    scope: callerScope,
    async run({ scope: { environment }, input: { holder, level } }) {
      const written = granting?.preGrant(holder, environment, level, 'settings') ?? failed
      return 'reason' in written ? written : done
    }
  }

  const preview: OperationHandler<typeof previewActivation> = {
    scope: callerScope,
    async run({ caller, input }) {
      if (!isHuman(caller)) return notYours
      const value = await activations?.preview(caller, input.agent)
      return value ? { ok: true, value } : { reason: 'no-profile' }
    }
  }

  const activate: OperationHandler<typeof activateAgent> = {
    scope: callerScope,
    async run({ caller, input: { agent, revision, level } }) {
      if (!isHuman(caller)) return notYours
      const result = (await activations?.activate(caller, agent, revision, level)) ?? failed
      return 'reason' in result ? result : done
    }
  }

  const withdraw: OperationHandler<typeof revokeActivation> = {
    scope: callerScope,
    async run({ caller, input }) {
      if (!isHuman(caller)) return notYours
      const result = activations?.revoke(caller, input.agent) ?? failed
      return 'reason' in result ? result : done
    }
  }

  const create: OperationHandler<typeof clientTokensCreate> = {
    scope: callerScope,
    async run({ scope: { environment }, input: { name } }) {
      if (!clientTokens) return notLoaded
      const created = await clientTokens.tokens.create(name, environment, 'window-token')
      if ('reason' in created) return { reason: createRefusal(created.reason) }
      return { ok: true, value: { token: created.token, entry: clientTokenRowOf(created.entry) } }
    }
  }

  const revoke: OperationHandler<typeof clientTokensRevoke> = {
    scope: callerScope,
    async run({ scope: { environment }, input: { clientId } }) {
      if (!clientTokens) return notLoaded
      const { tokens, platform } = clientTokens
      const here = clientTokenRowsIn(tokens.list(), environment, platform)
      if (!here.some((row) => row.clientId === clientId)) return { reason: 'unknown-client' }
      const revoked = await tokens.revoke(clientId, 'window-token')
      if (!('reason' in revoked)) return done
      return revoked.reason === 'invalid-name' ? writeFailed : { reason: revoked.reason }
    }
  }

  return {
    'access.journal': journal,
    'access.grant': grant,
    'access.pre-grant': preGrant,
    'access.preview-activation': preview,
    'access.activate-agent': activate,
    'access.revoke-activation': withdraw,
    'client-tokens.create': create,
    'client-tokens.revoke': revoke
  } as const
}
