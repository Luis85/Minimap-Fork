/**
 * Die eine Programmsuche je Anbieter (cli-aufrufe/07, ADR 0045): ein gewählter Pfad aus `userData/cli-calls.json`
 * überspringt die Suche und gilt nur mit passender Version (`programRelease`), sonst sucht der Port automatisch.
 * „Zurücksetzen“ nimmt den Pfad weg. Den Pfad liefert nur der Dateidialog des Fensters; die Seite nennt nie einen.
 *
 * Gelesen wird erst, wenn jemand fragt, und dann einmal, wie die Prompttexte (`prompts/index.ts`). Ist die Datei kaputt,
 * von einer neueren Fassung oder ein Eintrag ungültig, sucht der Anbieter automatisch, und das Protokoll sagt es als
 * `cli-calls.invalid`, ohne Pfad. Die Version prüft der Port einmal je Stand der Datei: Die Statusabfrage von Claude
 * fragt alle zwei Sekunden. Der gewählte Pfad steht nur hier (cli-aufrufe/48); der Port ist eine reine Abfrage.
 *
 * Migration: Der Pfad der Codex-Terminals (`file` in `provider-settings.json`) wird beim ersten Lesen
 * `programs.codex`; erst wenn das geschrieben ist, fällt der alte Schlüssel weg. Lässt sich `cli-calls.json` nicht
 * schreiben (neuere Fassung), wirkt der alte Pfad weiter.
 */
import * as v from 'valibot'
import { cliCallPath } from '../../shared/cli-calls/catalog'
import {
  isProgramProvider,
  plainOutput,
  programRelease,
  readCliCallFile,
  withProgram,
  type ChosenPrograms
} from '../../shared/cli-calls/overrides'
import { helpCallOf } from '../../shared/cli-calls/probe'
import { CLI_PROVIDERS, type ProgramProvider } from '../../shared/cli-calls/providers'
import type { Refused } from '../../shared/file-problem'
import { executableFile } from '../../shared/provider-settings'
import type {
  AgentPrograms,
  CallPrograms,
  FoundProgram,
  ProgramReason,
  ProgramSearch,
  ProgramVersion
} from '../ports/agent-cli'
import type { CallFiles } from '../ports/call-files'
import type { Logger } from '../ports/logger'
import type { StoredOverrides } from '../../shared/cli-calls/types'

type Located = FoundProgram | Refused<ProgramReason>
type Saved = { saved: true } | Refused<'unsaved'>

const missing = { reason: 'program-missing' } as const
const incompatible = { reason: 'program-incompatible' } as const
const unsaved = { reason: 'unsaved' } as const

/** Ohne ein einziges Flag ist eine Ausgabe keine Hilfe; sonst wäre jedes Zusatzargument unbekannt. */
const isHelp = (output: string) => /(^|\s)--?[A-Za-z]/.test(plainOutput(output))

/** Eine Probe und welche Ausgabe gilt; eine andere zählt als gescheitert. */
interface Probe {
  /** Der Aufruf des Wegs der Proben; gleiche Aufrufe teilen sich eine Antwort. */
  call: string
  /** Der Weg, für den die Hilfe gefragt ist; ohne ihn die Version. */
  helpFor?: string
  valid(output: string): boolean
}
const versionProbe: Probe = { call: 'version', valid: (output) => output.trim() !== '' }

/** Ohne Programmsuche (etwa der Dienst über dem Port von `agy`) gibt es kein Programm und nichts zu prüfen. */
export const noPrograms: CallPrograms = {
  locate: async () => missing,
  chosen: () => undefined,
  version: async () => missing,
  help: async () => undefined
}

export function createProgramLookup({
  files,
  programs,
  log,
  stored = () => ({})
}: {
  files: Pick<CallFiles, 'cliCalls' | 'legacyCodex'>
  programs: AgentPrograms
  log: Pick<Logger, 'info' | 'warn'>
  /** Die gespeicherten Abweichungen je Weg (cli-aufrufe/08): Die Probe `--version` nimmt die ihres Wegs. */
  stored?: StoredOverrides
}) {
  let chosen: ChosenPrograms | undefined
  /** Die Ausgaben der Proben je Anbieter, Aufruf, Stand der Datei und Abweichungen; auch laufende, nie gescheiterte. */
  const outputs = new Map<string, Promise<string | undefined>>()

  /** Der Pfad der Codex-Terminals aus der Zeit vor `cli-calls.json`. */
  function legacyCodex(): string | undefined {
    const file = files.legacyCodex.read()
    return v.is(executableFile, file) ? file : undefined
  }

  function write(change: (content: unknown) => Record<string, unknown>): boolean {
    let written = false
    try {
      files.cliCalls.update((content) => {
        written = true
        return change(content)
      })
    } catch {
      written = false
    }
    chosen = undefined
    return written
  }

  /** Zieht den alten Pfad um; bleibt er stehen, gilt er weiter. */
  function migrated(programs: ChosenPrograms): ChosenPrograms {
    const legacy = legacyCodex()
    if (!legacy) return programs
    if (!programs.codex && !write((content) => withProgram(content, 'codex', legacy)))
      return { ...programs, codex: legacy }
    files.legacyCodex.clear()
    return programs.codex ? programs : { ...programs, codex: legacy }
  }

  function load(): ChosenPrograms {
    const stored = files.cliCalls.read()
    if (!stored.ok && stored.reason === 'io') {
      log.warn('cli-calls.read', { reason: stored.reason })
      return {}
    }
    if (!stored.ok) log.info('cli-calls.invalid', { reason: stored.reason })
    const read = stored.ok ? readCliCallFile(stored.value) : { programs: {}, invalid: [] }
    for (const invalid of read.invalid) log.info('cli-calls.invalid', { ...invalid })
    try {
      chosen = migrated(read.programs)
    } catch {
      chosen = read.programs
    }
    return chosen
  }

  const current = (): ChosenPrograms => chosen ?? load()

  /**
   * Eine Probe beim Programm: bei gleichem Stand der Datei und gleichen Abweichungen die gemerkte Ausgabe.
   * `undefined`: Es gibt die Datei nicht, oder die Probe lief nicht durch; das nächste Mal fragt sie neu.
   */
  async function output(provider: ProgramProvider, file: string, probe: Probe): Promise<string | undefined> {
    const identity = await programs.identity(file)
    if (identity === undefined) return undefined
    const overrides = stored(CLI_PROVIDERS[provider].program.probe)
    const key = JSON.stringify([provider, probe.call, identity, overrides])
    const known = outputs.get(key)
    if (known) return known
    const run =
      probe.helpFor === undefined
        ? programs.version(provider, file, overrides)
        : programs.help(provider, file, probe.helpFor, overrides)
    const asked = run.then(
      (text) => (text !== undefined && probe.valid(text) ? text : undefined),
      () => undefined
    )
    outputs.set(key, asked)
    const answer = await asked
    if (answer === undefined) outputs.delete(key)
    return answer
  }

  /** Gibt es die Datei, und passt ihre Version zum Anbieter? */
  async function check(provider: ProgramProvider, file: string): Promise<Located> {
    if (!v.is(executableFile, file)) return incompatible
    if ((await programs.identity(file)) === undefined) return missing
    const answer = await output(provider, file, versionProbe)
    return answer !== undefined && programRelease(provider, answer)?.supported ? { file } : incompatible
  }

  /**
   * Das Programm des Anbieters für jeden seiner Wege: gewählt und geprüft, sonst automatisch gefunden. `fresh` sucht
   * auch neben einem gewählten Pfad neu: Claude startet ihn mit den Variablen der Login-Shell (ADR 0007).
   */
  async function locate(provider: ProgramProvider, search?: ProgramSearch): Promise<Located> {
    const file = current()[provider]
    if (!file) return (await (search ? programs.find(provider, search) : programs.find(provider))) ?? missing
    if (search?.fresh) await programs.find(provider, search).catch(() => undefined)
    return check(provider, file)
  }

  return {
    locate,
    async version(provider: ProgramProvider): Promise<ProgramVersion> {
      const located = await locate(provider)
      if ('reason' in located) return located
      if (located.shell !== undefined) return { reason: 'unsupported' }
      const answer = await output(provider, located.file, versionProbe)
      if (answer === undefined) return { reason: 'unanswered' }
      const release = programRelease(provider, answer)
      if (!release) return incompatible
      return release.supported ? { version: release.version } : { ...incompatible, version: release.version }
    },
    /** Minimaps eigene Wege fragen keine Hilfe, ein Alias der Login-Shell gibt keine (ADR 0007). */
    async help(path: string): Promise<string | undefined> {
      const provider = cliCallPath(path)?.provider
      if (!provider || !isProgramProvider(provider)) return undefined
      const located = await locate(provider).catch(() => missing)
      if ('reason' in located || located.shell !== undefined) return undefined
      // Codex hat eine Hilfe je Unterbefehl (Q14), die übrigen Anbieter eine für alle Wege.
      const call = helpCallOf(provider, path)
      const answer = await output(provider, located.file, { call, helpFor: path, valid: isHelp })
      return answer === undefined ? undefined : plainOutput(answer)
    },
    /** Der gewählte Pfad; `undefined`: automatisch. */
    chosen: (provider: ProgramProvider): string | undefined => current()[provider],
    /** Prüft den Pfad aus dem Dateidialog und speichert ihn nur, wenn er passt. */
    async choose(provider: ProgramProvider, file: string): Promise<Located | Refused<'unsaved'>> {
      const result = await check(provider, file)
      if ('reason' in result) return result
      if (!write((content) => withProgram(content, provider, file))) return unsaved
      return result
    },
    /** Zurück zur automatischen Suche. */
    async reset(provider: ProgramProvider): Promise<Saved> {
      if (!write((content) => withProgram(content, provider, undefined))) return unsaved
      if (provider === 'codex') files.legacyCodex.clear()
      await programs.find(provider, { fresh: true })
      return { saved: true }
    }
  }
}

export type ProgramLookup = ReturnType<typeof createProgramLookup>
