/** Die Seite „Systemmonitor“ (systemmonitor/01): Prozesse mit CPU, Speicher und Art als Wort, nur zum Ansehen. */
export const systemMonitor = {
  title: 'Systemmonitor',
  intro: 'Die Prozesse von Minimap, alle 2 s neu, solange diese Seite sichtbar ist. Nur zum Ansehen.',
  caption: 'Prozesse von Minimap',
  /** Der Name der Fläche, die mit den Pfeiltasten rollt. */
  region: 'Tabelle der Prozesse',
  waiting: 'Messe …',
  columns: {
    process: 'Prozess',
    kind: 'Art',
    pid: 'PID',
    cpu: 'CPU',
    memory: 'Speicher',
    history: 'Verlauf 60 s'
  },
  kinds: {
    main: 'Hauptprozess',
    window: 'Fenster',
    gpu: 'GPU',
    helper: 'Hilfsprozess',
    worker: 'Worker'
  },
  /** Die Summe oben; die Werte sind schon formatiert. */
  total: (cpu: string, memory: string) => `Zusammen: ${cpu} CPU, ${memory} Speicher`,
  /** Was ein Screenreader statt der Linie hört. */
  history: (peak: string) => `CPU in den letzten 60 s, höchstens ${peak}`
}

export type SystemMonitorMessages = typeof systemMonitor
