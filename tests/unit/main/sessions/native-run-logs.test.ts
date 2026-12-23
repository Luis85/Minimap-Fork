import { expect, it } from 'vitest'
import { absolutePath } from '@src/shared/brands'
import { fakeNativeFolders } from '@tests/fakes/native-folders'
import { fakeNativeProvider } from '@tests/fakes/native-agent-provider'
import { testSessions } from '@tests/fakes/native-app-data'
import { fileApproval } from './native-session-setup'
import { defaultPolicy } from '@src/shared/sessions/log-policy'
const root = absolutePath('/a')
it.each([
  { enabled: true, verified: true, block: false },
  { enabled: false, verified: true, block: false },
  { enabled: true, verified: false, block: false },
  { enabled: true, verified: true, block: true }
])(
  'sichert nur geprüfte Blöcke mit aktiver Aufbewahrung ($enabled, $verified, $block)',
  async ({ enabled, verified, block }) => {
    const { approve, data, registry, emit, run, request, readText } = await fileApproval()
    registry.retainRunLogs(
      () => enabled,
      () => ({ ...defaultPolicy(), global: block ? ['SRC\\*.TS'] : [] })
    )
    readText.mockResolvedValue({ text: 'unverändert\nalt\n', version: '1' })
    expect(await approve()).toEqual({ value: true })
    emit({
      ...run,
      kind: 'resolved',
      actionId: request.actionId,
      requestId: request.requestId,
      decision: 'approve',
      sequence: 5
    })
    readText.mockResolvedValue({ text: 'unverändert\ntoken=geheim\n', version: '2' })
    emit({
      ...run,
      kind: 'tool',
      sequence: 6,
      tool: {
        actionId: request.actionId,
        action: 'file',
        target: request.subject,
        status: 'completed',
        provenance: 'provider',
        diff: { base: null, coverage: verified ? 'complete' : 'partial', text: '@@ -2 +2 @@\n-alt\n+token=geheim' }
      }
    })
    emit({ ...run, kind: 'completed', sequence: 7 })
    const pending = registry.shutdown()
    if (enabled) expect(pending).toBeInstanceOf(Promise)
    else expect(pending).toBeUndefined()
    await pending
    expect(registry.shutdown()).toBeUndefined()
    registry.dispose()
    const next = testSessions(data, fakeNativeProvider(), fakeNativeFolders())
    const found = next.relations(root)
    if ('reason' in found) throw Error(found.reason)
    const saved = found.value[0]!.verifiedDiffs
    if (block) expect(found.value[0]?.omittedDiffs).toEqual([6])
    if (enabled && verified && !block)
      expect(saved).toMatchObject([
        { commandId: 'one', files: [{ path: 'src/a.ts', sequence: 6, patch: '@@ 2 @@\n- alt\n+ token=•••' }] }
      ])
    else expect(saved).toBeUndefined()
    expect(JSON.stringify(saved ?? [])).not.toMatch(/unverändert|geheim/)
    next.dispose()
  }
)
