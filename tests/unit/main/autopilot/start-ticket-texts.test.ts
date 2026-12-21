/**
 * Der Start ohne Klick nimmt Bausteine der Vorlage mit den wirksamen Prompttexten (cli-aufrufe/23): ein
 * überschriebener Baustein wirkt auch in den Vorlagen des Autopiloten.
 */
import { expect, it, vi } from 'vitest'
import { startTicketUnattended } from '@src/main/autopilot/start-ticket'
import type { ClaudeProcess } from '@src/main/ports/claude-cli'
import { catalogueTexts } from '@src/shared/prompts/text-of'
import type { PromptTextId } from '@src/shared/prompts/texts/ids'
import {
  environment,
  launchOf,
  put,
  started,
  startDependencies,
  TICKET,
  ticketText,
  useStartWorld
} from './start-ticket-world'

useStartWorld()

it('setzt einen überschriebenen Baustein in die Vorlage des Autopiloten ein', async () => {
  await put(environment, TICKET, ticketText('task'))
  const runClaude = vi.fn<ClaudeProcess['runClaude']>(started)
  const { deps } = startDependencies(runClaude)
  const languages: string[] = []
  const promptTexts = (language: 'de' | 'en') => {
    languages.push(language)
    const own = catalogueTexts(language)
    return (id: PromptTextId) => (id === 'block.autopilot-worktree' ? 'Arbeite allein im Worktree.' : own(id))
  }
  await startTicketUnattended({ ...deps, language: () => 'de', promptTexts }, environment, TICKET)
  const { prompt } = launchOf(runClaude)
  expect(languages).toEqual(['de'])
  expect(prompt).toContain('\n\nArbeite allein im Worktree.\n\n')
  expect(prompt).not.toContain('Du arbeitest ohne mich')
  expect(prompt).not.toContain('{{baustein:')
})
