// Die Daten des Reiters „Umgebung“ im Clickdummy. In der App kämen sie aus Environment-, Git-Branch- und
// Worktree-Store sowie aus dem Snapshot der nativen Session (Hintergrundaufgaben, Datenquelle offen).

export interface Place {
  /** Der Ordner der Session; `parent` ist der Pfad darüber, kurz. */
  folder: { name: string; parent: string }
  branch?: string | undefined
  repository?: string | undefined
}

export interface Worktree {
  name: string
  branch: string
  /** Die Session arbeitet in diesem Worktree. */
  current?: boolean
}

export type TaskKind = 'agent' | 'shell'
export type TaskStatus = 'running' | 'done' | 'failed' | 'stopped'

export interface Task {
  id: string
  kind: TaskKind
  title: string
  status: TaskStatus
  /** Minuten seit dem Start, bei beendeten die Laufzeit. */
  minutes: number
}

export interface EnvironmentFacts {
  place: Place
  worktrees: Worktree[]
  /** Pfad der Anweisungsdatei, ohne Datei „Hinzufügen“. */
  instructions?: string | undefined
  memory: boolean
}

export const facts: EnvironmentFacts = {
  place: { folder: { name: 'Minimap', parent: 'C:\\Projects' }, branch: 'main', repository: 'MichaelKayos/Minimap' },
  worktrees: [
    { name: 'kontakte', branch: 'docs/kontakte' },
    { name: 'kontakte-04', branch: 'feature/kontakte-04' },
    { name: 'kontakte-02', branch: 'feature/kontakte-02' },
    { name: 'kontakte-01', branch: 'feature/kontakte-01' }
  ],
  instructions: 'AGENTS.md',
  memory: true
}

export const tasks: Task[] = [
  { id: 't1', kind: 'agent', title: 'Kontakte 02: Format und Länderwahl', status: 'running', minutes: 30 },
  { id: 't2', kind: 'agent', title: 'Kontakte 04: Eigenes Profil', status: 'running', minutes: 30 },
  { id: 't3', kind: 'agent', title: 'Kontakte 01: Clickdummy', status: 'running', minutes: 28 },
  { id: 't4', kind: 'shell', title: 'npm run clickdummy -- kontakte/profil', status: 'running', minutes: 14 },
  { id: 't5', kind: 'shell', title: 'npm run check:fast', status: 'failed', minutes: 3 },
  { id: 't6', kind: 'agent', title: 'Kontakte 03: Import', status: 'done', minutes: 22 }
]

/** Lastdaten: zwölf Worktrees und vierzehn Aufgaben. */
export const loadFacts: EnvironmentFacts = {
  ...facts,
  worktrees: Array.from({ length: 12 }, (_, i) => {
    const n = String(i + 1).padStart(2, '0')
    return { name: `kontakte-${n}`, branch: `feature/kontakte-${n}`, current: i === 6 }
  })
}

export const loadTasks: Task[] = Array.from({ length: 14 }, (_, i) => {
  const status: TaskStatus = i < 9 ? 'running' : i < 12 ? 'done' : 'failed'
  return {
    id: `l${i}`,
    kind: i % 3 === 2 ? 'shell' : 'agent',
    title: i % 3 === 2 ? `npm run test -- shard ${i}` : `Kontakte ${String(i + 1).padStart(2, '0')}: Teilaufgabe`,
    status,
    minutes: 95 - i * 6
  }
})

const long =
  'feature/kontakte-04-eigenes-profil-mit-avatar-upload-und-sehr-langem-namen-der-nicht-in-eine-zeile-passt'

export const longFacts: EnvironmentFacts = {
  place: {
    folder: { name: 'minimap-mit-einem-ausgesprochen-langen-ordnernamen', parent: 'C:\\Users\\dev\\Projects\\Kunden' },
    branch: long,
    repository: 'eine-sehr-lange-organisation/ein-sehr-langes-repository'
  },
  worktrees: [{ name: 'kontakte-04-eigenes-profil-mit-avatar', branch: long, current: true }],
  instructions: 'AGENTS.md',
  memory: true
}

export const noGitFacts: EnvironmentFacts = {
  place: { folder: { name: 'Notizen', parent: 'C:\\Users\\dev' } },
  worktrees: [],
  instructions: undefined,
  memory: false
}

/** Die Session arbeitet im Worktree kontakte-04: Ordner und Branch oben sind seine, das Hauptverzeichnis steht in der Liste. */
export const worktreeFacts: EnvironmentFacts = {
  ...facts,
  place: { ...facts.place, folder: { name: 'kontakte-04', parent: 'C:\\Projects\\Minimap\\.claude\\worktrees' }, branch: 'feature/kontakte-04' },
  worktrees: [{ name: 'Minimap', branch: 'main' }, ...facts.worktrees.filter((tree) => tree.name !== 'kontakte-04')]
}
