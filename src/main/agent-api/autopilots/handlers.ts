/**
 * Die Handler von „Einen Autopiloten vorschlagen“ (workflows/78). Die Umgebung ist die des Aufrufers, der Name des
 * Vorschlagenden der, unter dem Minimap ihn kennt (`nameOf`), nie eine Angabe aus der Eingabe. Nennt der Aufruf einen
 * Vorschlag einer anderen Umgebung, weist das Tor ihn über `scope` als `outside-scope` ab. Ein Aufruf aus einem Fenster
 * (`owner`) hat keinen Vorschlagenden: Er liest Ereignisse und Liste, `propose` und `withdraw` weist `needsHolder` ab
 * (E268, `../needs-holder.ts`).
 */
import {
  hasHolder,
  holderOf,
  type AccessHolder,
  type CallerInEnvironment,
  type HeldCaller
} from '../../../shared/agent-api/caller'
import type {
  autopilotEvents,
  autopilotList,
  autopilotPropose,
  autopilotWithdraw
} from '../../../shared/agent-api/operations/propose-an-autopilot'
import type { AutopilotProposals } from '../../ports/autopilot-proposals'
import { callerScope, type OperationHandler } from '../gate'
import { needsHolder } from '../needs-holder'

export interface AutopilotHandlerParts {
  /** Der Dienst entsteht erst mit den Routen; bis dahin antwortet jede Operation `unavailable`. */
  proposals: () => AutopilotProposals | undefined
  nameOf: (holder: AccessHolder) => string
}

const unavailable = { reason: 'unavailable' } as const

export function autopilotHandlers({ proposals, nameOf }: AutopilotHandlerParts) {
  const proposerOf = (caller: HeldCaller) => ({ holder: holderOf(caller), name: nameOf(holderOf(caller)) })

  /** Das Ziel ist die Umgebung des genannten Vorschlags, sonst die des Aufrufers. */
  async function scope({ caller, input }: { caller: CallerInEnvironment; input: { proposal?: string | undefined } }) {
    const environment = input.proposal === undefined ? undefined : proposals()?.environmentOf(input.proposal)
    return { ...(await callerScope({ caller })), ...(environment && { environment }) }
  }

  const events: OperationHandler<typeof autopilotEvents> = {
    scope: callerScope,
    async run() {
      const service = proposals()
      return service ? { ok: true, value: service.events() } : unavailable
    }
  }
  const list: OperationHandler<typeof autopilotList> = {
    scope: callerScope,
    async run({ caller }) {
      const holder = hasHolder(caller) ? holderOf(caller) : undefined
      const value = await proposals()?.overview(caller.environment, holder)
      if (!value) return unavailable
      return 'reason' in value ? value : { ok: true, value }
    }
  }
  const propose = needsHolder<typeof autopilotPropose>({
    scope,
    async run({ caller, input }) {
      const made = await proposals()?.propose(caller.environment, proposerOf(caller), input)
      if (!made) return unavailable
      if ('reason' in made) return made
      const { id, trigger, parallel, startsPerDay, existing } = made
      return { ok: true, value: { proposal: id, trigger, parallel, startsPerDay, existing } }
    }
  })
  const withdraw = needsHolder<typeof autopilotWithdraw>({
    scope,
    async run({ caller, input: { proposal } }) {
      const done = proposals()?.withdraw(caller.environment, proposerOf(caller), proposal)
      if (!done) return unavailable
      return 'reason' in done ? done : { ok: true, value: { proposal } }
    }
  })
  return {
    'autopilots.events': events,
    'autopilots.list': list,
    'autopilots.propose': propose,
    'autopilots.withdraw': withdraw
  } as const
}
