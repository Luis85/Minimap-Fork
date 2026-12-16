import type { SystemMonitorMessages } from '../de/system-monitor'

export const systemMonitor: SystemMonitorMessages = {
  title: 'System monitor',
  intro: 'The processes of Minimap and its terminals, refreshed every 2 s while this page is visible. View only.',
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
  terminals: {
    title: 'Terminals',
    caption: 'Processes in the terminals of Minimap, by folder',
    none: 'No terminal open.',
    noFolder: 'No folder',
    unknown: 'Processes not available',
    empty: 'No process inside',
    unavailable: 'not available',
    show: 'Show',
    showLabel: (name: string) => `Show ${name}`
  },
  terminalKinds: {
    shell: 'Shell',
    attach: 'Agent attached',
    direct: 'Agent direct',
    start: 'Start terminal'
  },
  total: (cpu: string, memory: string) => `Total: ${cpu} CPU, ${memory} memory`,
  history: (peak: string) => `CPU over the last 60 s, at most ${peak}`
}
