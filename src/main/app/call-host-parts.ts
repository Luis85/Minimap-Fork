/**
 * Aufrufe und Prompts im Zusammenbau (cli-aufrufe/07, 15): die Programmsuche, die erst später entsteht, und die
 * Prompttexte für die Anbieter. Aus `host-parts.ts` gelöst.
 */
import type { CallPrograms } from '../ports/agent-cli'
import type { PromptTextOf } from '../../shared/prompts/text-of'
import type { AppParts } from './app-parts'

/** Die Prompttexte der App mit eingesetzten Bausteinen, für jeden Anbieter dieselben; ohne Dienst keine. */
export const promptsOf = (prompts: Parameters<AppParts['logged']>[5]): PromptTextOf | undefined =>
  prompts && ((id) => prompts().filled(id))

/** Die Programmsuche, die erst nach den Teilen entsteht, die sie bekommen; gefragt wird sie erst bei einem Start. */
export const laterPrograms = (programs: () => CallPrograms): CallPrograms => ({
  locate: (provider, search) => programs().locate(provider, search),
  chosen: (provider) => programs().chosen(provider),
  version: (provider) => programs().version(provider),
  help: (path) => programs().help(path)
})
