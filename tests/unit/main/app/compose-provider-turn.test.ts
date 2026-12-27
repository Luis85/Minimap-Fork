import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { APP_FILES } from '@src/main/ports/app-data'
import { DRAFT_QUESTION, draftReply, fakeAssistant } from '@tests/fakes/assistant-runtime'
import { parts, run, useComposeFolder } from './compose-fakes'
import { project, serveFolders } from './serve-core.board.testutil'

useComposeFolder()

/** Über die Tür bis zum Anbieter. composeProviders muss die Richtlinie mit dem Register des Profils verbinden. */
it('der echte Zusammenbau registriert genau einen Einzelturn für den Workflow-Assistenten', async () => {
  const folder = project()
  const model = fakeAssistant(draftReply())
  const logged = parts().logged()
  const { ask } = await serveFolders([folder], {
    over: {
      logged: () => ({ ...logged, agentProvider: { ...logged.agentProvider, turns: model.turns } })
    }
  })
  const reply = await ask(folder, ['workflows', 'ask-assistant', JSON.stringify(DRAFT_QUESTION)])
  expect(reply.ok).toBe(true)
  expect(model.runs).toHaveLength(1)
  const saved: unknown = JSON.parse(readFileSync(join(run.folder, APP_FILES.sessionRegister), 'utf8'))
  expect(saved).toMatchObject({
    byEnvironment: {
      [folder]: [
        {
          backend: { provider: logged.agentProvider.id },
          place: { environment: folder, cwd: folder },
          origin: { singleTurn: 'assistant', automatic: true },
          lifecycle: 'ended',
          reason: 'exited'
        }
      ]
    }
  })
}, 20_000)
