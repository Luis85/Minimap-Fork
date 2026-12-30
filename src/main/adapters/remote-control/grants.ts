/** Bitten um eine Freigabe (checks/11): Lesen und entscheiden darf nur ein Gerät mit dem Recht, Freigaben zu erteilen. */
import * as v from 'valibot'
import { remoteGrantDecision } from '../../../shared/remote/grants'
import type { RemoteChat } from '../../ports/remote-control'

interface GrantScope {
  readonly chat: Pick<RemoteChat, 'grants'>
  readonly token: string
  readonly devices: { controls(token: string): boolean }
  readonly finish: (status: number, data?: string, kind?: string) => void
  allowed(): boolean
}
const JSON_TYPE = 'application/json'

export async function readGrants({ chat, token, devices, finish, allowed }: GrantScope): Promise<void> {
  if (!devices.controls(token)) return finish(403)
  const list = await chat.grants.list()
  // Zugang und Recht können während des Lesens enden.
  if (!allowed()) return finish(401)
  if (!devices.controls(token)) return finish(403)
  finish(200, JSON.stringify(list), JSON_TYPE)
}

export async function decideGrant(
  input: unknown,
  { chat, token, devices, finish, allowed }: GrantScope
): Promise<void> {
  const decision = v.safeParse(remoteGrantDecision, input)
  if (!decision.success) return finish(400)
  // Auch ohne das Recht: Das Tor weist ab und hält den Versuch fest.
  const answer = await chat.grants.decide(decision.output, () => allowed() && devices.controls(token))
  if (!allowed()) return finish(401)
  if ('value' in answer) return finish(204)
  if (answer.reason === 'right') return finish(403)
  finish(409, JSON.stringify(answer), JSON_TYPE)
}
