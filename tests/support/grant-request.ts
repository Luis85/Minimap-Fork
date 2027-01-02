/** Eine Bitte um Freigabe, wie sie beim Menschen ankommt (checks/11). */
import type { GrantRequest } from '@src/shared/workflows/grant-requests'

export const grantRequest = (part: Partial<GrantRequest> = {}): GrantRequest => ({
  id: 'bitte',
  workflow: { id: 'checks:lint', version: '2', file: 'checks:lint@2.published.bpmn' },
  name: 'Lint',
  askers: ['Codex'],
  reason: 'Ich prüfe meinen Fix.',
  askedAt: 1,
  rights: [{ workflow: 'Lint', steps: ['lint'], right: 'script', target: 'pruefen/lint.mjs', level: 'full' }],
  sources: [{ path: 'pruefen/lint.mjs', before: 'alt\n', after: 'neu\n' }],
  approvedAt: Date.UTC(2026, 11, 3, 12),
  seen: 'stand-1',
  ...part
})
