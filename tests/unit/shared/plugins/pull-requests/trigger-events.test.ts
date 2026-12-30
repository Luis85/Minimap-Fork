// Auslöser der Erweiterung Pull Requests im Workflow (remote-control/236).
import { describe, expect, it } from 'vitest'
import { readBpmn } from '@src/shared/workflows/bpmn'
import { wakesOf } from '@src/shared/workflows/trigger-events'
import { validateWorkflow } from '@src/shared/workflows/validation'

const [source = ''] = Object.values(
  import.meta.glob<string>('/fixtures/workflows/triggers/file.bpmn', { query: '?raw', import: 'default', eager: true })
)

/** Was die Prüfung an einem Start mit diesem Auslöser bemängelt. */
const codes = (event: string, where?: object) => {
  const read = readBpmn(source)
  if ('reason' in read) throw new Error(read.reason)
  const { definition } = read
  const start = definition.nodes.find((node) => node.kind === 'start')
  if (!start) throw new Error('Start fehlt')
  start.settings = { trigger: { kind: 'event', event, ...(where && { where }) } }
  return validateWorkflow(definition).findings.map(({ code }) => code)
}

describe('Auslöser der Pull Requests', () => {
  it('weist Commits in einem Branch ohne ganzen Branchnamen ab (remote-control/236)', () => {
    const pushed = 'pull-requests.branch-pushed'
    expect(codes(pushed)).toContain('missingBranch')
    expect(codes(pushed, { branch: { prefix: 'feature/' } })).toContain('missingBranch')
    expect(codes(pushed, { branch: 'main' })).not.toContain('missingBranch')
  })
  it('weist Kommentare Fremder als Auslöser ab und hört sonst nur auf Schreibberechtigte (remote-control/236)', () => {
    const comment = 'pull-requests.comment-added'
    expect(codes(comment, { author: 'outsider' })).toContain('foreignComments')
    expect(codes(comment)).not.toContain('foreignComments')
    for (const where of [undefined, { number: '7' }, { author: 'writer' }])
      expect(wakesOf({ kind: 'event', event: comment, ...(where && { where }) }, '/shop')).toEqual([
        expect.objectContaining({ name: comment, where: expect.objectContaining({ author: 'writer' }) })
      ])
  })
})
