// Nur feste Quellenbezeichner verlassen das Inventar. Keine Pfade, Nutzlasten oder Rückrufe.
export const registrationSources = {
  boardSnapshot: { kind: 'observers', owner: 'projectMap' },
  sessionList: { kind: 'observers', owner: 'projectMap' },
  nativeSessions: { kind: 'observers', owner: 'projectMap' },
  worktreeViews: { kind: 'observers', owner: 'projectMap' },
  ticketCreated: { kind: 'subscriptions', owner: 'projectMap' },
  projectChanges: { kind: 'subscriptions', owner: 'projectMap' },
  projectRefresh: { kind: 'timers', owner: 'projectMap' },
  workflowTick: { kind: 'polling', owner: 'workflowMonitor' },
  inventoryRefresh: { kind: 'reactive', owner: 'studio' },
  evidenceReset: { kind: 'reactive', owner: 'studio' }
} as const

export type RegistrationSource = keyof typeof registrationSources
interface Registration {
  id: number
  source: RegistrationSource
  started: number
  last?: number
  ended?: number
  deliveries: number
}

export type TrackActivity = ReturnType<typeof createActivityLedger>['start']

/** Ein Protokoll je Host bzw. Fenster. Der Ordner dient nur zur Auswahl, nie als Ausgabefeld. */
export function createActivityLedger() {
  let next = 0
  const rows = new Map<Registration, string>()
  const recent: Registration[] = []
  return {
    start(environment: string, source: RegistrationSource) {
      const row: Registration = { id: ++next, source, started: Date.now(), deliveries: 0 }
      rows.set(row, environment)
      return {
        notify() {
          if (row.ended !== undefined) return
          row.last = Date.now()
          row.deliveries++
        },
        dispose() {
          if (row.ended !== undefined) return
          row.ended = Date.now()
          recent.push(row)
          if (recent.length > 256) rows.delete(recent.shift()!)
        }
      }
    },
    read(environment: string) {
      const selected: Registration[] = []
      for (const [row, root] of rows) if (root === environment) selected.push({ ...row })
      return selected
    },
    clear() {
      rows.clear()
      recent.length = 0
    }
  }
}
