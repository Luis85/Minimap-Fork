/** Startet die Prüfungen eines Branches nacheinander und liest, was ihr Ende bedeutet. */
import { spawn } from 'node:child_process'
import type { Step } from '../lib/parallel-steps.mjs'

/** Wie ein Schritt endete. */
interface Ending {
  code: number | null
  signal: string | null
  out: string
}

type CheckState = 'bestanden' | 'rot' | 'abgebrochen' | 'ausgelassen' | 'nicht nötig'

export interface Check {
  name: string
  state: CheckState
  seconds?: number
  /** Warum sie nicht bestand oder nicht lief. */
  why?: string
  /** Rote Testdateien und Fälle, einzeln. */
  failed?: string[]
  /** Das Ende der Ausgabe, nur wenn sie nicht bestand. */
  output?: string
}

/** Startet ohne Shell und ohne Eingabe: Eine Rückfrage bekäme sofort das Ende der Eingabe, statt zu warten. */
export const runStep = (root: string, { file, args }: Pick<Step, 'file' | 'args'>): Promise<Ending> =>
  new Promise((resolve) => {
    const child = spawn(file, args, { cwd: root, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true })
    let out = ''
    const collect = (part: string): void => {
      out += part
    }
    child.stdout.setEncoding('utf8').on('data', collect)
    child.stderr.setEncoding('utf8').on('data', collect)
    child.on('error', (error) => resolve({ code: null, signal: null, out: `${out}${error.message}` }))
    child.on('close', (code, signal) => resolve({ code, signal, out }))
  })

const ESC = String.fromCodePoint(27)
const plain = (out: string): string => out.replaceAll(new RegExp(`${ESC}\\[[0-9;]*m`, 'g'), '')

/** So melden Vitest, Node und Rust, dass ein Kind oder ein Worker weggenommen wurde; der Aufrufer endet dann mit 1. */
const TAKEN =
  /\bsignal: \d+ \(SIG|\b(?:killed|terminated) (?:by|with) (?:signal )?SIG|JavaScript heap out of memory|Worker (?:exited unexpectedly|terminated due to reaching memory limit)|Cannot allocate memory|\bENOMEM\b/

const MOST_FAILED = 30
/** Zeile für Zeile statt mit einem Muster über alles: Die Ausgabe ist fremd, und viel Leerraum kostete sonst Sekunden. */
const failedIn = (out: string): string[] => {
  const red = out.split(/[\n\r]/).flatMap((line) => {
    const said = line.trim()
    return /^FAIL\s/.test(said) ? said.slice(4).trimStart() : []
  })
  return [...new Set(red)].slice(0, MOST_FAILED)
}

const LAST_LINES = 60
const tail = (out: string): string => out.trimEnd().split('\n').slice(-LAST_LINES).join('\n')

/** Ab 128 meldet eine Shell oder npm das Signal, mit dem ihr Kind endete. */
const signalOf = ({ code, signal }: Ending): string | undefined => {
  if (signal) return signal
  return code !== null && code >= 128 ? `Exit ${code}` : undefined
}

/** Vitest endet mit `--passWithNoTests` auch dann mit 0, wenn es keine einzige Datei fand. */
const passedWith = (out: string): Omit<Check, 'name' | 'seconds'> =>
  /^No (?:affected )?test files found/m.test(out)
    ? { state: 'ausgelassen', why: 'Vitest fand keinen Test dazu' }
    : { state: 'bestanden' }

/** Warum ein Schritt abbrach, statt zu urteilen; sonst `undefined`. Ein roter Test (`hasFailed`) ist ein Urteil. */
function whyAborted(ending: Ending, out: string, hasFailed: boolean, toolError?: number): string | undefined {
  const taken = signalOf(ending)
  if (taken && !hasFailed) return `vom System beendet (${taken})`
  if (ending.code === null) return 'startet nicht'
  if (!hasFailed && TAKEN.test(out)) return 'ein Teil wurde vom System beendet'
  return ending.code === toolError ? `das Werkzeug lief nicht (Exit ${toolError})` : undefined
}

/**
 * Das Urteil über einen Schritt. „Abgebrochen“ ist nie grün, aber auch kein Befund: Fehlte nur der Speicher, sucht sonst
 * jemand einen Fehler, den es nicht gibt. Steht ein roter Test in der Ausgabe, bleibt es rot. `toolError` ist der Exit-Code,
 * mit dem das Programm sagt, dass es selbst nicht lief.
 */
export function judge(ending: Ending, toolError?: number): Omit<Check, 'name' | 'seconds'> {
  const out = plain(ending.out)
  if (ending.code === 0) return passedWith(out)
  const failed = failedIn(out)
  const output = tail(out)
  const why = whyAborted(ending, out, failed.length > 0, toolError)
  if (why) return { state: 'abgebrochen', why, output }
  return { state: 'rot', ...(failed.length && { failed }), output }
}
