/**
 * Aufzeichnung des heutigen Texts (cli-aufrufe/14): der Auftrag eines Starts durch den Autopiloten, wie `planStart`
 * in `autopilot/start-ticket.ts` ihn baut: eingebaute Vorlage des Einstiegs (`autopilotTemplate`), gefüllt mit
 * `fillPrompt`, mit dem Absatz für den Worktree (`promptForWorktree`), dessen Platzhalter der Start einsetzt
 * (`prepareStartInput` in `sessions/direct-start.ts`). In de und en.
 */
import { describe, expect, it } from 'vitest'
import { autopilotEntryOf, autopilotTemplate } from '@src/shared/autopilot/unattended-start'
import { entryPath } from '@src/shared/brands'
import { fillWorktreePlaceholders, promptForWorktree } from '@src/shared/git/worktree-agent'
import type { Language } from '@src/shared/i18n'
import { builtinTemplates } from '@src/shared/workflow/builtin-templates'
import { defaultConfig } from '@src/shared/workflow/config'
import { fillPrompt } from '@src/shared/workflow/prompt'
import { expectGolden } from '@tests/unit/shared/prompts/golden'

const config = defaultConfig(
  { inbox: 'Eingang', clarify: 'Klären', ready: 'Bereit', build: 'Bauen', verify: 'Nachprüfen', closed: 'Geschlossen' },
  'P',
  'F',
  'B'
)
const entry = '.scratch/anmeldung/issues/01-login.md'
const feature = { title: 'Anmeldung', path: entryPath('.scratch/anmeldung'), hasSpec: true }
const worktree = { name: 'anmeldung-01', branch: 'minimap/anmeldung-01', base: 'main' }

describe.each<Language>(['de', 'en'])('Autopilot (%s)', (language) => {
  it.each(['task', 'bug'])('Ticket vom Typ %s', (type) => {
    const ticket = { path: entry, type, status: 'ready-for-agent', stage: 'build', references: ['docs/login.md'] }
    const template = autopilotTemplate([], autopilotEntryOf(type)!, builtinTemplates(language, config))
    expect(template).toBeDefined()
    const filled = fillPrompt(template!.prompt, { kind: 'ticket', ticket, feature } as never, config, language)
    const prompt = promptForWorktree(filled, { inWorktree: true, ticket: entry, language })
    expectGolden(`autopilot/${type}.${language}.txt`, fillWorktreePlaceholders(prompt, worktree))
  })
})
