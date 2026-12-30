/**
 * Was dieser Rechner für die Entwicklung kann: aus gemessenen Angaben werden Einstellungen und Einschränkungen. Eine
 * Einschränkung nennt, welche Prüfungen hier nichts beweisen, damit niemand ihre Ursache im eigenen Code sucht. Rein,
 * ohne Zugriff auf das System.
 */
import { isSmallMachine } from '../lib/machine-queue.mjs'

const GB = 1024 ** 3
/** Ein Schreiber mit seinen schnellen Prüfungen braucht so viel (AGENTS.md, „Resource budget“). */
const SCHREIBER = { gb: 2, kerne: 2 }
/** Die typbewusste Regelprüfung allein; darunter beendet das System sie neben anderen Läufen. */
const OXLINT_GB = 8

/** Was nicht messbar war, ist `undefined` und wird gesagt. */
export interface Rechner {
  system: NodeJS.Platform
  node: string
  /** Hauptnummern, die das Projekt trägt. */
  nodeErlaubt: number[]
  git?: string
  sshKeygen: boolean
  root: boolean
  speicher: number
  speicherFrei: number
  kerne: number
  abhaengigkeiten: boolean
  hauptordner: boolean
  /** `rest`: nur `gh api` mit REST geht, `gh pr` nicht. */
  github: 'ja' | 'rest' | 'nein'
}
interface Befund {
  /** `halt`: So kann niemand bauen. */
  art: 'halt' | 'einschraenkung' | 'hinweis'
  text: string
}

const zahlen = (version: string): number[] => version.match(/\d+/g)?.slice(0, 2).map(Number) ?? []

/** Echte Git-Tests brauchen 2.45 (`merge-tree` mit Baum als Basis und die Regeln für fremde Ordner). */
function gitZuAlt(git: string): boolean {
  const [haupt = 0, neben = 0] = zahlen(git)
  return haupt < 2 || (haupt === 2 && neben < 45)
}

/** So viele Schreiber passen nebeneinander; ein Viertel des Speichers bleibt frei. */
export const schreiber = ({ kerne, speicherFrei }: Pick<Rechner, 'kerne' | 'speicherFrei'>): number =>
  Math.max(1, Math.min(Math.floor(kerne / SCHREIBER.kerne), Math.floor(((speicherFrei / GB) * 0.75) / SCHREIBER.gb)))

type Vielleicht = (Befund | false)[]

/** Ohne das kann hier niemand bauen, oder es wäre am falschen Ort. */
const zumBauen = ({ node, nodeErlaubt, git, abhaengigkeiten, hauptordner }: Rechner): Vielleicht => [
  !nodeErlaubt.includes(zahlen(node)[0] ?? 0) && {
    art: 'halt',
    text: `Node ${node}; das Projekt braucht ${nodeErlaubt.join(' oder ')}.`
  },
  !abhaengigkeiten && {
    art: 'halt',
    text: '`node_modules` fehlt: `npm run worktree:add` verknüpft sie, sonst `npm ci`.'
  },
  git === undefined && { art: 'halt', text: 'Git antwortet nicht.' },
  hauptordner && {
    art: 'hinweis',
    text: 'Das ist der Hauptordner. Gebaut wird in einem eigenen Worktree (`npm run worktree:add`).'
  }
]

/** Diese Prüfungen beweisen hier nichts. */
const zuDenTests = ({ system, git, sshKeygen, root }: Rechner): Vielleicht => [
  git !== undefined &&
    gitZuAlt(git) && {
      art: 'einschraenkung',
      text: `Git ${git} ist älter als 2.45: Tests mit echtem Git (\`git-panel-native\`, \`*.real-git\`, \`git-launch\`, \`pull-requests/service\`) können hier rot sein, ohne dass der Code schuld ist.`
    },
  !sshKeygen && {
    art: 'einschraenkung',
    text: '`ssh-keygen` fehlt: Tests mit signierten Commits (`git-panel-native`) sind hier rot.'
  },
  root &&
    system !== 'win32' && {
      art: 'einschraenkung',
      text: 'Läuft als root: Schreibschutz greift nicht, Tests dazu (`conformance*.platform`, „ohne Leserechte“) sind hier rot. Unter Linux ohne diese Rechte starten: `setpriv --bounding-set=-dac_override,-dac_read_search --inh-caps=-dac_override,-dac_read_search <befehl>`.'
    }
]

const zumSpeicher = ({ speicher, speicherFrei }: Rechner): Vielleicht => [
  isSmallMachine({}, speicher) && {
    art: 'einschraenkung',
    text: 'Kleiner Rechner: `check:push` und `check:fast` lassen oxlint aus, die CI prüft es. `npx oxlint` und `npm run lint` hier nicht von Hand über alles starten, sie füllen den Speicher.'
  },
  !isSmallMachine({}, speicher) &&
    speicherFrei < OXLINT_GB * GB && {
      art: 'einschraenkung',
      text: `Nur ${Math.round(speicherFrei / GB)} GB frei: \`check:push\` braucht für oxlint bis ${OXLINT_GB} GB. Bricht es mit SIGKILL ab, allein wiederholen.`
    },
  !isSmallMachine({}, speicher) &&
    speicher < 17 * GB && {
      art: 'hinweis',
      text: '`MINIMAP_KLEINER_RECHNER=1` setzen, sobald mehr als einer hier arbeitet; die Schritte laufen dann nacheinander.'
    }
]

const ZU_GITHUB: Partial<Record<Rechner['github'], string>> = {
  rest: '`gh pr` und `gh run` gehen hier nicht, `gh api repos/{owner}/{repo}/…` schon.',
  nein: 'Kein Zugriff auf GitHub: Pull Request, Labels und CI-Ergebnis nennt der Nutzer.'
}

export function befundeAus(rechner: Rechner): Befund[] {
  const github = ZU_GITHUB[rechner.github]
  const befunde: Vielleicht = [
    ...zumBauen(rechner),
    ...zuDenTests(rechner),
    ...zumSpeicher(rechner),
    github !== undefined && { art: 'hinweis', text: github }
  ]
  return befunde.filter((befund) => befund !== false)
}

const SYSTEM: Partial<Record<NodeJS.Platform, string>> = { win32: 'Windows', darwin: 'macOS', linux: 'Linux' }
/** Der Name für Berichte: „geprüft unter …“. */
export const systemName = (system: NodeJS.Platform): string => SYSTEM[system] ?? system
/** Was von hier aus niemand belegt; gehört in jede Lieferung. */
export const ungeprueft = (system: NodeJS.Platform): string[] =>
  Object.entries(SYSTEM).flatMap(([kennung, name]) => (kennung === system ? [] : [name]))
