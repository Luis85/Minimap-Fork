/** Je Operation, die über Tickets entscheidet (workflow-board/86), eine gültige Eingabe an `ticket` mit dem Stand `revision`. */
export const decisionExamples = ({ ticket, revision }: { ticket: string; revision: string }) => {
  const head = 'b'.repeat(40)
  return {
    'board.decide-ticket': { ticket, revision, notes: [], action: { kind: 'accept' } },
    'board.quick-accept-ticket': { ticket, revision, worktree: '/tree', head, runs: ['lauf'] },
    'board.adopt-independent-review': {
      ...{ ticket, revision, session: '4b1d5f0e-3c1a-4d52-9d3e-0a6f2f6f9f10', reviewed: 'c0ffee' }
    },
    'board.set-feature-autopilot': { autopilot: true, features: ['alpha'] },
    'board.set-feature-fastlane': { fastlane: true, features: ['alpha'] },
    'board.set-independent-review': { enabled: true }
  } as const satisfies Record<string, object>
}
