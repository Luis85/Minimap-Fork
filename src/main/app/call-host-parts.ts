/**
 * Aufrufe und Prompts im Zusammenbau (cli-aufrufe/07, 15): der Pfad eines Programms aus der Programmsuche und die
 * Prompttexte für die Anbieter. Aus `host-parts.ts` gelöst.
 */
import type { CallPrograms, LocateProgram } from '../ports/agent-cli'
import type { PromptTextId } from '../../shared/prompts/texts/ids'
import type { AppParts } from './app-parts'

/** Die Prompttexte der App, roh (`text`) und mit Bausteinen (`filled`); ohne Dienst keine. */
export function promptsOf(prompts: Parameters<AppParts['logged']>[5]) {
  if (!prompts) return {}
  return { text: (id: PromptTextId) => prompts().text(id), filled: (id: PromptTextId) => prompts().filled(id) }
}

/** Die Programmsuche, die erst nach den Teilen entsteht, die sie bekommen; gefragt wird sie erst bei einem Start. */
export const laterPrograms = (programs: () => CallPrograms): CallPrograms => ({
  locate: (provider, search) => programs().locate(provider, search),
  chosen: (provider) => programs().chosen(provider),
  version: (provider) => programs().version(provider),
  help: (path) => programs().help(path)
})

/** Der Pfad des Programms aus der Programmsuche (cli-aufrufe/07); ohne Suche oder ohne Fund keiner. */
export function programFile(locate: LocateProgram | undefined, provider: 'antigravity') {
  return async () => {
    const found = await locate?.(provider)
    return found && 'file' in found ? found.file : undefined
  }
}
