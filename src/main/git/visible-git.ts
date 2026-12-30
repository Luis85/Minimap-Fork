/**
 * Fetch, Pull und Push laufen sichtbar in node-pty (ADR 0022, I6): `git`
 * selbst als Programm des Terminals, mit der Umgebung einer Shell, damit
 * Credential-Helper und ssh-agent des Systems gelten und Git im Terminal
 * fragt, wie es das im Terminal des Nutzers täte. Minimap fängt keine Abfrage
 * ab, antwortet nie selbst und merkt sich nichts; was der Nutzer tippt, geht
 * nur an dieses `git`.
 *
 * Das Terminal bleibt zu, bis die Ausgabe nach einer Abfrage aussieht
 * (`promptState` in `src/shared/git/git-prompt.ts`): sofort bei einer
 * bekannten Abfrage, sonst nach `PROMPT_QUIET_MS` Ruhe mit einer angefangenen
 * Zeile, solange `git` noch läuft. Dann meldet `prompt` es einmal.
 * „Abbrechen“ beendet `git` samt allem, was es startete (`tree: 'session'`, ADR 0018).
 */
import { promptState, promptTail, PROMPT_QUIET_MS } from '../../shared/git/git-prompt'
import type { ShellCommand } from '../ports/host-platform'
import type { PtyPort } from '../ports/pty'
import { startProgram, type ProgramRun } from '../terminal'

/** So viel der Ausgabe bleibt für das Ergebnis (`push --porcelain` steht am Ende). */
const KEPT_OUTPUT_CHARS = 64_000

/** Die Größe, bis die Oberfläche das Terminal aufklappt und ihre meldet. */
const START_SIZE = { cols: 100, rows: 12 }

/** Wie ein sichtbarer Lauf endete: Exit-Code und Ausgabe, oder warum es keinen gab. */
export type VisibleGitEnd =
  | { exitCode: number; output: string }
  | { reason: 'missing' | 'cancelled' | 'failed' | 'lost' | 'refused' | 'interrupted' }

export interface VisibleGitRun {
  /** Was der Nutzer im aufgeklappten Terminal tippt. */
  input(data: string): void
  resize(cols: number, rows: number): void
  /** „Abbrechen“: beendet `git` und alles, was es startete. */
  cancel(): boolean
  readonly done: Promise<VisibleGitEnd>
}

export interface VisibleGitParts {
  pty: Pick<PtyPort, 'spawn'>
  /** `HostPlatform.gitTerminal`: wo `git` liegt und mit welcher Umgebung. */
  gitTerminal(): Promise<ShellCommand | undefined>
  /** Ruhe vor einer angefangenen Zeile, bis sie als Abfrage gilt; Tests geben weniger. */
  quietMs?: number
}

interface VisibleGitListeners {
  indexFile?: string
  current?(): boolean
  validate?(): Promise<boolean>
  /** Jede Ausgabe, auch solange das Terminal zu ist: Die Oberfläche zeigt sie beim Aufklappen. */
  output(data: string): void
  /**
   * Git fragt etwas. Höchstens einmal je Lauf; `known` ist `false`, wenn nur eine angefangene Zeile stehen blieb.
   */
  prompt(known: boolean): void
  /**
   * `false`: Nur eine bekannte Abfrage zählt, nie eine angefangene Zeile. Für Läufe mit Hooks ohne Fenster: Ein langsamer
   * Hook gibt „Tests laufen ...“ aus und rechnet weiter; ihn abzubrechen ließe Git mitten im Schreiben stehen.
   */
  guesses?: boolean
  /** `false`: Kein Fenster zeigt den Lauf. Dann fragt Git nur im Terminal, nie über ein Programm mit eigenem Fenster. */
  attended?: boolean
}

/**
 * Ohne Fenster kostet ein falscher Treffer den Lauf statt nur ein aufgeklapptes Terminal; darum gilt eine angefangene
 * Zeile dort erst nach längerer Ruhe als Abfrage.
 */
const UNATTENDED_QUIET_MS = 10_000

/**
 * Ohne Fenster: Ein Hilfsprogramm, das ein eigenes Fenster öffnet (`core.askPass`, ssh, Git Credential Manager), wartete auf
 * niemanden. Git fragt dann im Terminal, und dort ist die Abfrage zu sehen.
 */
const UNATTENDED_ENV = { GIT_ASKPASS: '', SSH_ASKPASS: '', SSH_ASKPASS_REQUIRE: 'never', GCM_INTERACTIVE: 'never' }

/** Startet `git <args>` im Ordner `repo` sichtbar in einer PTY. */
export function runVisibleGit(
  parts: VisibleGitParts,
  repo: string,
  args: readonly string[],
  listeners: VisibleGitListeners
): VisibleGitRun {
  let handle: ProgramRun | undefined
  let cancelled = false
  let size = START_SIZE
  const done = (async (): Promise<VisibleGitEnd> => {
    const command = await parts.gitTerminal().catch(() => undefined)
    if (cancelled || listeners.current?.() === false) return { reason: 'cancelled' }
    if (!command) return { reason: 'missing' }
    if (listeners.validate && !(await listeners.validate().catch(() => false))) return { reason: 'refused' }
    if (cancelled || listeners.current?.() === false) return { reason: 'cancelled' }
    const started = startProgram(parts.pty, {
      file: command.file,
      args: [...command.args, ...args],
      cwd: repo,
      env: {
        ...Object.fromEntries(
          Object.entries(command.env).filter((entry): entry is [string, string] => entry[1] !== undefined)
        ),
        ...(listeners.attended === false && UNATTENDED_ENV),
        ...(listeners.indexFile && { GIT_INDEX_FILE: listeners.indexFile })
      },
      ...size,
      tree: 'session'
    })
    handle = started
    const quietMs = parts.quietMs ?? (listeners.attended === false ? UNATTENDED_QUIET_MS : PROMPT_QUIET_MS)
    return watch(started, quietMs, listeners, () => cancelled)
  })()
  return {
    input: (data) => handle?.input(data),
    resize(cols, rows) {
      size = { cols, rows }
      handle?.resize(cols, rows)
    },
    cancel() {
      cancelled = true
      if (!handle) return false
      handle.stop('terminate')
      return true
    },
    done
  }
}

/** Liest die Ausgabe, erkennt eine Abfrage und wartet auf das Ende. */
function watch(
  handle: ProgramRun,
  quietMs: number,
  listeners: VisibleGitListeners,
  cancelled: () => boolean
): Promise<VisibleGitEnd> {
  let output = ''
  let prompted = false
  let quiet: ReturnType<typeof setTimeout> | undefined
  const prompt = (known: boolean): void => {
    clearTimeout(quiet)
    if (prompted) return
    prompted = true
    listeners.prompt(known)
  }
  const data = handle.onData((text) => {
    output = (output + text).slice(-KEPT_OUTPUT_CHARS)
    listeners.output(text)
    if (prompted) return
    clearTimeout(quiet)
    const state = promptState(promptTail(output))
    if (state === 'prompt') prompt(true)
    else if (state === 'partial' && listeners.guesses !== false) quiet = setTimeout(() => prompt(false), quietMs)
  })
  return new Promise((resolve) => {
    const exit = handle.onExit((ended, proof) => {
      clearTimeout(quiet)
      data.dispose()
      exit.dispose()
      // Auch bei bestätigtem Wurzelende fehlen Exitcode und Nachweis über Git-Kinder.
      if (ended.kind !== 'exited' && proof !== 'never-started') resolve({ reason: 'lost' })
      else if (ended.kind !== 'exited') resolve({ reason: 'failed' })
      // killed bezeichnet die Anforderung. Git kann vor dem Signal erfolgreich geendet haben.
      else if (ended.signal || (ended.code !== 0 && (ended.killed || cancelled()))) resolve({ reason: 'interrupted' })
      else resolve({ exitCode: ended.code, output })
    })
  })
}
