/** Übersetzt den bestehenden Fenstervertrag in die lesenden Katalogoperationen. */
import { sessionsList, sessionsRead } from '../../../shared/agent-api/operations/read-sessions'
import * as ops from '../../../shared/agent-api/operations/native-preflight'
import { operationRequest } from '../../../shared/contract/operation-request'
import type { HistoryQuery } from '../../../shared/sessions/provider-history'
import type { NativeSnapshot } from '../../../shared/sessions/native-session'
import type { WindowConnection } from '../../ports/connection'
import { askGate, type AgentOperationParts } from './agent-operations'

type Provider = NativeSnapshot['providerId']
function unwrap<T>(answer: { value: { result: T } } | { reason: string }) {
  if ('value' in answer) return { value: answer.value.result }
  const { reason } = answer
  switch (reason) {
    case 'permission-required':
    case 'missing':
    case 'unsupported':
      return { reason }
    default:
      return { reason: 'unavailable' as const }
  }
}

export function nativePreflight(parts: AgentOperationParts) {
  const list = askGate(parts, operationRequest(sessionsList))
  const connection = askGate(parts, operationRequest(ops.providersConnection))
  const runtime = askGate(parts, operationRequest(ops.providersRuntime))
  const capabilities = askGate(parts, operationRequest(ops.providersCapabilities))
  const skills = askGate(parts, operationRequest(ops.nativeFolderSkills))
  const files = askGate(parts, operationRequest(ops.nativeFolderFiles))
  const folders = askGate(parts, operationRequest(ops.nativeFolders))
  const discover = askGate(parts, operationRequest(ops.nativeDiscover))
  return {
    async snapshot(session: NativeSnapshot['sessionId'], page: WindowConnection) {
      const reply = await askGate(parts, operationRequest(sessionsRead))(
        { session, snapshot: true, limit: 1, length: 1 },
        page
      )
      return 'value' in reply ? reply.value.conversation : undefined
    },
    async list(page: WindowConnection) {
      const reply = await list({ details: true, kind: 'native', limit: 1 }, page)
      return 'value' in reply && reply.value.snapshots
        ? { value: reply.value.snapshots }
        : { reason: 'unavailable' as const }
    },
    async overview(page: WindowConnection) {
      const reply = await list({ details: true, kind: 'native', overviews: true, limit: 1 }, page)
      return 'value' in reply && reply.value.overview
        ? reply.value.overview
        : { revision: 0, sessions: [], reason: 'unavailable' as const }
    },
    async connection(provider: Provider, page: WindowConnection) {
      const response = unwrap(await connection({ provider }, page))
      return 'value' in response
        ? response.value
        : { state: 'unavailable' as const, subscription: false as const, reason: response.reason }
    },
    async runtime(provider: Provider, page: WindowConnection) {
      return unwrap(await runtime({ provider }, page))
    },
    async capabilities(provider: Provider, page: WindowConnection) {
      return unwrap(await capabilities({ provider }, page))
    },
    async folderSkills(provider: Provider, page: WindowConnection) {
      const response = unwrap(await skills({ provider }, page))
      return 'value' in response ? response.value : response
    },
    async folderFiles(provider: Provider, page: WindowConnection) {
      return unwrap(await files({ provider }, page))
    },
    async folders(page: WindowConnection) {
      return unwrap(await folders({}, page))
    },
    async discover(session: NativeSnapshot['sessionId'], query: HistoryQuery, page: WindowConnection) {
      const input = query.kind === 'page' ? { session, key: query.key } : { session, archived: query.archived }
      return unwrap(await discover(input, page))
    }
  }
}
