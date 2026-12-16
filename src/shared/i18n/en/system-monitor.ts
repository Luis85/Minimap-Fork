import type { SystemMonitorMessages } from '../de/system-monitor'

export const systemMonitor: SystemMonitorMessages = {
  title: 'System monitor',
  intro: 'The processes of Minimap, refreshed every 2 s while this page is visible. View only.',
  caption: 'Processes of Minimap',
  region: 'Process table',
  waiting: 'Measuring …',
  columns: {
    process: 'Process',
    kind: 'Kind',
    pid: 'PID',
    cpu: 'CPU',
    memory: 'Memory',
    history: 'Last 60 s'
  },
  kinds: {
    main: 'Main process',
    window: 'Window',
    gpu: 'GPU',
    helper: 'Helper process',
    worker: 'Worker'
  },
  total: (cpu: string, memory: string) => `Total: ${cpu} CPU, ${memory} memory`,
  history: (peak: string) => `CPU over the last 60 s, at most ${peak}`
}
