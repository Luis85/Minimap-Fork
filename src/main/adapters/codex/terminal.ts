import { win32 } from 'node:path'
import type { CliCalls } from '../../ports/agent-cli'
import type { ProviderInstance } from '../../ports/provider-instance'
import { terminalArgument } from '../../../shared/prompts/encode/terminal'

type Settings = () => { enabled: boolean }
type Direct = Extract<NonNullable<ProviderInstance['terminal']>, { strategy: 'direct' }>

/** Nur eine `codex.exe`: keine Batchdatei und keine Auflösung relativ zum Projekt. */
const isCodex = (file: string | undefined): file is string =>
  file !== undefined && win32.isAbsolute(file) && win32.basename(file).toLowerCase() === 'codex.exe'

/**
 * Interaktive CLI: Den Aufruf des Wegs `codex.terminal` bereitet der Startdienst vor (cli-aufrufe/52), mit Programm und
 * der Umgebung des Terminals. Keine Einstellungen des nativen Servers übernehmen.
 */
export function codexTerminal(
  settings: Settings,
  { prepare, programs }: Pick<CliCalls, 'prepare' | 'programs'>
): Direct {
  const disabled = { reason: 'unavailable' } as const
  const incompatible = { reason: 'incompatible' } as const
  return {
    strategy: 'direct',
    async availability() {
      if (!settings().enabled) return disabled
      const found = await programs.locate('codex')
      if (!settings().enabled) return disabled
      if ('reason' in found) return found.reason === 'program-missing' ? { reason: 'not-installed' } : incompatible
      return isCodex(found.file) ? { value: { models: [] } } : incompatible
    },
    async launch(cwd, options, prompt = '', worktree) {
      // Der Schutzsatz aller Argument-Wege (Kodierer `terminal`, cli-aufrufe/20): Steuerzeichen entfernt,
      // Einzelwortschutz; Überlänge ist eine ungültige Eingabe.
      const argument = terminalArgument(prompt)
      if (options.model || options.effort || 'reason' in argument) return { reason: 'invalid' }
      if (!settings().enabled) return disabled
      // Der Prompt steht nach `--` (Katalog `codex.terminal`).
      const input = { kind: 'argument', value: argument.value } as const
      const plan = await prepare('codex.terminal', { values: {}, input, ...(worktree && { worktree }) }, cwd)
      if (!settings().enabled) return disabled
      if ('reason' in plan) return { reason: plan.reason === 'program-missing' ? 'not-installed' : 'invalid' }
      if (!isCodex(plan.program)) return incompatible
      return { value: { file: plan.program, args: [...plan.args], env: { ...plan.environment }, startMarker: null } }
    }
  }
}
