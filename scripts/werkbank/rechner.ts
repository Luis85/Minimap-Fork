/**
 * Was dieser Rechner für die Entwicklung kann: aus gemessenen Angaben werden Einstellungen und Einschränkungen. Eine
 * Einschränkung nennt, welche Prüfungen hier nichts beweisen, damit niemand ihre Ursache im eigenen Code sucht. Rein,
 * ohne Zugriff auf das System.
 */
const GB = 1024 ** 3
/** Ein Schreiber mit seinen schnellen Prüfungen braucht so viel (AGENTS.md, „Resource budget“). */
const SCHREIBER = { gb: 2, kerne: 2 }
/** Die typbewusste Regelprüfung allein; darunter beendet das System sie neben anderen Läufen. */
const OXLINT_GB = 8

/** Was nicht messbar war, ist `undefined` und wird gesagt. */
export interface Rechner {
  system: NodeJS.Platform
  node: string
  /** Ordner mit einer passenden Fassung, die nur nicht im Suchpfad steht. */
  nodeDaneben?: string
  /** Hauptnummern, die das Projekt trägt. */
  nodeErlaubt: number[]
  git?: string
  sshKeygen: boolean
  root: boolean
  speicher: number
  speicherFrei: number
  /** Lassen die Prüfungen hier etwas aus (`isSmallMachine`)? `MINIMAP_KLEINER_RECHNER` geht vor. */
  klein: boolean
  kerne: number
  /** `anders`: nicht, was `package-lock.json` verlangt. */
  abhaengigkeiten: 'da' | 'anders' | 'fehlen'
  /** Das Programm Electron; `npm install --ignore-scripts` holt nur sein Paket. */
  electron: boolean
  hauptordner: boolean
  /** Dem Klon fehlt ältere Historie. */
  flach: boolean
  /** Nimmt `origin` einen neuen Branch an? Gefragt mit einem Push, der nichts überträgt. */
  schreibrecht: boolean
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
const zumBauen = ({ node, nodeErlaubt, nodeDaneben, git, abhaengigkeiten, hauptordner }: Rechner): Vielleicht => [
  !nodeErlaubt.includes(zahlen(node)[0] ?? 0) && {
    art: 'halt',
    text: `Node ${node}; das Projekt braucht ${nodeErlaubt.join(' oder ')}.${nodeDaneben ? ` Liegt schon da: \`export PATH=${nodeDaneben}:$PATH\`, in jedem Aufruf der Shell.` : ''}`
  },
  abhaengigkeiten === 'anders' && {
    art: 'halt',
    text: `\`node_modules\` passt nicht zu \`package-lock.json\`: ${hauptordner ? '`npm ci`' : '`node scripts/install/prepare-worktree.mjs`, nie `npm ci` durch eine Verknüpfung'}.`
  },
  abhaengigkeiten === 'fehlen' && {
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
const zuDenTests = ({ system, git, sshKeygen, root, abhaengigkeiten, electron }: Rechner): Vielleicht => [
  abhaengigkeiten !== 'fehlen' &&
    !electron && {
      art: 'einschraenkung',
      text: 'Electron ist nicht geladen: E2E und die App starten hier nicht, Unit-Tests schon. Nachholen mit `node node_modules/electron/install.js`.'
    },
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

const zumSpeicher = ({ speicher, speicherFrei, klein }: Rechner): Vielleicht => [
  klein && {
    art: 'einschraenkung',
    text: 'Kleiner Rechner: `check:push` und `check:fast` lassen oxlint aus, die CI prüft es. `npx oxlint` und `npm run lint` hier nicht von Hand über alles starten, sie füllen den Speicher.'
  },
  !klein &&
    speicherFrei < OXLINT_GB * GB && {
      art: 'einschraenkung',
      text: `Nur ${Math.round(speicherFrei / GB)} GB frei: \`check:push\` braucht für oxlint bis ${OXLINT_GB} GB. Bricht es mit SIGKILL ab, allein wiederholen.`
    },
  !klein &&
    speicher < 17 * GB && {
      art: 'hinweis',
      text: '`MINIMAP_KLEINER_RECHNER=1` setzen, sobald mehr als einer hier arbeitet; die Schritte laufen dann nacheinander.'
    }
]

/** Was erst beim Liefern auffiele. */
const zumLiefern = ({ flach, schreibrecht }: Rechner): Vielleicht => [
  !schreibrecht && {
    art: 'einschraenkung',
    text: '`origin` nimmt keinen neuen Branch an: Kein Schreibrecht oder keine Verbindung. Vor dem ersten Ticket dem Nutzer sagen; er richtet den Zugang ein.'
  },
  flach && {
    art: 'hinweis',
    text: 'Flacher Klon: Ältere Commits fehlen. Vor einem Vergleich mit `main` oder dem Beginn des Branches `git fetch --unshallow origin`.'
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
    ...zumLiefern(rechner),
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
