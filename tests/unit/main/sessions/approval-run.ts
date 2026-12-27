import { jsonNativeHistory } from '@src/main/adapters/app-data/native-history'
import { vi } from 'vitest'
import { parse } from 'valibot'
import { actionId, nativeRequestId as requestId } from '@src/shared/sessions/native-values'
import { absolutePath } from '@src/shared/brands'
import { createNativeSessions } from '@src/main/sessions'
import { createSessionOwnership } from '@src/main/providers'
import { fakeNativeFolders } from '@tests/fakes/native-folders'
import { fakeNativeProvider } from '@tests/fakes/native-agent-provider'
import { nativeAppData } from '@tests/fakes/native-app-data'
import type { ProviderAnswer } from '@src/shared/sessions/native-provider'

const root = absolutePath('/a')

/** Ein Lauf mit Freigaben; der Anbieter bestätigt jede Antwort mit seinem eigenen `resolved`. */
export async function approvalRun(allows?: () => boolean, shell = true) {
  const data = nativeAppData()
  const provider = fakeNativeProvider('wait')
  const source = vi.spyOn(provider, 'open')
  const readText = vi.fn(async () => ({ text: 'alt', version: '1' }))
  const registry = createNativeSessions(
    jsonNativeHistory(data),
    provider,
    fakeNativeFolders(),
    { readText },
    allows,
    createSessionOwnership()
  )
  const opened = await registry.open(root)
  if ('reason' in opened) throw Error(opened.reason)
  const { sessionId } = opened.value.snapshot
  const found = registry.find(root, sessionId)
  const source0 = source.mock.calls[0]?.[1]
  if ('reason' in found || !source0) throw Error('Quelle fehlt')
  const emit = source0
  const item = found.value
  provider.capabilities = async () => ({
    value: {
      version: '1',
      models: [{ id: 'm', efforts: [], defaultEffort: null }],
      profiles: ['approval'],
      features: {
        stream: 'confirmed',
        sandbox: 'confirmed',
        'file-approval': 'confirmed',
        'command-approval': 'confirmed'
      }
    }
  })
  const options = { profile: 'approval' as const, effort: null, model: 'm', ...(shell && { shell: true as const }) }
  await item.start({ commandId: 'one', sessionId, prompt: 'Test', references: [], options })
  if (item.snapshot.phase !== 'active') throw Error('Lauf fehlt')
  const run = { sessionId, runId: item.snapshot.runId }
  const next = () => ({ ...run, sequence: item.snapshot.sequence + 1 })
  const answer = vi.spyOn(provider, 'answer').mockImplementation(async (input: ProviderAnswer) => {
    emit({
      ...next(),
      kind: 'resolved',
      decision: input.decision,
      requestId: input.requestId,
      actionId: input.actionId
    })
    return { value: true }
  })
  function request(
    id: string,
    kind: 'file' | 'command' | 'tool' | 'question' = 'file',
    tool?: string,
    serverEntry?: string,
    subject?: string
  ) {
    const target = {
      requestId: parse(requestId, id),
      actionId: parse(actionId, 'act-' + id),
      subject: subject ?? 'src/' + id + '.ts'
    }
    if (kind === 'file') {
      const tool = {
        actionId: target.actionId,
        action: 'file',
        target: target.subject,
        status: 'running',
        provenance: 'proposal'
      } as const
      emit({ ...next(), kind: 'tool', tool })
    }
    emit({
      ...next(),
      kind: 'requested',
      request: { ...target, kind, ...(tool && { tool }), ...(serverEntry && { serverEntry }) }
    })
    return { ...run, ...target }
  }
  const settled = () => new Promise((resolve) => setTimeout(resolve, 0))
  const decisions = () =>
    item.entry.conversation.history.flatMap((turn) =>
      turn.events.flatMap((event) => (event.kind === 'resolved' ? [event.decision] : []))
    )
  return { registry, item, data, provider, readText, answer, request, emit, next, settled, decisions, sessionId }
}
