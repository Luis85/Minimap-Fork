/** Checks und Bitten um Zugriff (checks/14): Alles, was etwas ändert, braucht das Recht, Freigaben zu erteilen. */
import * as v from 'valibot'
import {
  remoteAccessDecision,
  remoteCheckOrder,
  remoteCheckGroupOrder,
  type RemoteCheckRefusal,
  type RemoteCheckGroupRefusal
} from '../../../shared/remote/checks'
import type { RemoteChat } from '../../ports/remote-control'

interface CheckScope {
  readonly chat: Pick<RemoteChat, 'checks'>
  readonly token: string
  readonly devices: { controls(token: string): boolean }
  readonly finish: (status: number, data?: string, kind?: string) => void
  allowed(): boolean
}

const JSON_TYPE = 'application/json'

/** Wer um Zugriff bittet, sieht nur, wer ihn auch erteilen darf. */
export async function readAccess({ chat, token, devices, finish, allowed }: CheckScope): Promise<void> {
  if (!devices.controls(token)) return finish(403)
  const list = await chat.checks.access()
  // Zugang und Recht können während des Lesens enden.
  if (!allowed()) return finish(401)
  if (!devices.controls(token)) return finish(403)
  finish(200, JSON.stringify(list), JSON_TYPE)
}

/** Auch ohne das Recht geht der Auftrag bis zum Tor: Es weist ab und hält den Versuch fest. */
const orders =
  <T>(
    schema: v.GenericSchema<unknown, T>,
    send: (
      checks: RemoteChat['checks'],
      order: T,
      authorized: () => boolean
    ) => Promise<{ value: true } | { reason: RemoteCheckRefusal | RemoteCheckGroupRefusal }>
  ) =>
  async (input: unknown, { chat, token, devices, finish, allowed }: CheckScope): Promise<void> => {
    const order = v.safeParse(schema, input)
    if (!order.success) return finish(400)
    const answer = await send(chat.checks, order.output, () => allowed() && devices.controls(token))
    if (!allowed()) return finish(401)
    if ('value' in answer) return finish(204)
    if (answer.reason === 'right') return finish(403)
    finish(409, JSON.stringify(answer), JSON_TYPE)
  }

export const orderCheck = orders(remoteCheckOrder, (checks, order, authorized) => checks.order(order, authorized))
export const saveGroup = orders(remoteCheckGroupOrder, (checks, order, authorized) =>
  checks.saveGroup(order, authorized)
)
export const decideAccess = orders(remoteAccessDecision, (checks, decision, authorized) =>
  checks.decideAccess(decision, authorized)
)
