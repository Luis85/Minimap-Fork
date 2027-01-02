// Job 18 „Vom Handy aus weiterarbeiten“, Use Case 9 (job.md, remote-control/431): Der Agent fragt in seinem Chat, das Handy
// antwortet, der Rechner zeigt die Antwort. Wie die Fragen in den Speicher kommen: seite-im-chat.mjs. Rechte, veraltete
// Fassungen und gleichzeitige Antworten prüfen tests/unit/main/ipc/plugins/interactions/phone-questions.test.ts und
// tests/unit/renderer/src/phone/AgentQuestions.test.ts.
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { byRole, e2eRoot, expect, page as computer, test } from '../../support/harness.mjs'
import { removeDecisions, storedQuestion } from '../../support/decisions.mjs'
import { nordlicht } from '../../support/nordlicht.mjs'
import { setSettings } from '../../support/start-state.mjs'
import { allowControl, togglePanel, useStartState } from './ausgangslage.mjs'
import { answer, chatWithAgent, order, publishInChat } from './seite-im-chat.mjs'

const choice = {
  type: 'choice',
  question: 'Wer testet zuerst?',
  options: [
    { id: 'pilot', label: 'Pilotgruppe' },
    { id: 'alle', label: 'Alle' }
  ]
}

/** Eine Auswahlfrage und eine eigene Seite, die nur der Rechner zeigt. */
function questions(session) {
  const record = storedQuestion('auswahl', session, { title: 'Testlauf' })
  const revisions = record.revisions.map((revision) => ({
    ...revision,
    interaction: { ...revision.interaction, level: 'quick', content: choice }
  }))
  return {
    auswahl: { ...record, revisions },
    seite: storedQuestion('seite', session, { title: 'Entwurf ansehen' })
  }
}

const eventsOf = async (id) => {
  const file = JSON.parse(await readFile(join(e2eRoot, 'profile', 'interactions.json'), 'utf8'))
  const { interaction } = Object.values(file.environments)[0].interactions[id].revisions.at(-1)
  return interaction.events.map(({ kind, payload }) => ({ kind, payload }))
}

nordlicht(({ restartAndOpenProject }) => {
  test.describe('Vom Handy aus weiterarbeiten › Eine Frage des Agenten beantworten', () => {
    test.afterEach(() => setSettings({ interactionsDefault: false }))
    useStartState()
    test.afterEach(removeDecisions)

    // 1. Umgebung öffnen, freigeben, Handy koppeln, Auftrag vom Handy → die Antwort.
    // 2. Der Agent stellt zwei Fragen → im selben Chat stehen beide, ohne „Freigaben“ nur zum Lesen.
    // 3. „Freigaben und Terminaleingaben erlauben“ am Rechner, „Alle“, „Antworten“ → „Beantwortet“, im Speicher eine Antwort.
    //    Der Agent wartet längst nicht mehr: Sein Chat geht von selbst weiter, genau einmal (remote-control/432).
    // 4. Die eigene Seite führt an den Rechner; eigene Worte → „Beantwortet“, ebenso im Speicher.
    // 5. „Entscheidungen“ am Rechner → „Alle“ ist gewählt und lässt sich nicht mehr ändern.
    test('Die Antwort vom Handy gilt, steht im Speicher und am Rechner', async () => {
      test.setTimeout(120_000)
      const { page, port } = await test.step('Freigeben, koppeln, Auftrag vom Handy: die Antwort', () =>
        chatWithAgent(restartAndOpenProject))
      // Nur wo Agenten Fragen lesen dürfen, bekommt er die Antwort.
      await setSettings({ interactionsDefault: true })
      const card = (name) => page.getByRole('region', { name: 'Frage' }).filter({ hasText: name })
      const [asked, own] = [card('Wer testet zuerst?'), card('Entwurf ansehen')]

      await test.step('Der Agent fragt: Beide Fragen stehen im Chat, zu lesen, nicht zu beantworten', async () => {
        await publishInChat(restartAndOpenProject, port, questions)
        await expect(asked).toBeVisible({ timeout: 30_000 })
        await expect(own).toBeVisible()
        await expect(asked.getByText(/Antworten darf dieses Gerät nicht/)).toBeVisible()
        await expect(asked.getByRole('radio', { name: 'Alle' })).toBeDisabled()
        await expect(byRole('button', 'Antworten', asked)).toHaveCount(0)
        expect(await page.evaluate(() => Reflect.get(window, 'sameLoad'))).toBe(true)
      })

      await test.step('Erlauben, „Alle“, „Antworten“: „Beantwortet“, im Speicher genau eine Antwort', async () => {
        await togglePanel()
        await allowControl()
        await asked.getByRole('radio', { name: 'Alle' }).check()
        await byRole('button', 'Antworten', asked).click()
        await expect(asked.getByText('Beantwortet')).toBeVisible()
        await expect.poll(() => eventsOf('auswahl')).toEqual([{ kind: 'answer', payload: { optionId: 'alle' } }])
      })

      await test.step('Der Agent arbeitet von selbst weiter, genau einmal', async () => {
        const log = byRole('log', order, page)
        await expect(log.getByText('Frage beantwortet')).toHaveCount(1, { timeout: 15_000 })
        await expect(log.getByText(answer)).toHaveCount(2)
        await expect(asked.getByText(/zugestellt|laufenden Auftrag/)).toHaveCount(0)
      })

      await test.step('Die eigene Seite: der Hinweis auf den Rechner, eigene Worte kommen an', async () => {
        await expect(own.getByText('Vollständig am Rechner ansehen')).toBeVisible()
        await own.getByRole('textbox').fill('Passt so')
        await byRole('button', 'Antworten', own).click()
        await expect(own.getByText('Beantwortet')).toBeVisible()
        await expect.poll(() => eventsOf('seite')).toEqual([{ kind: 'custom_answer', payload: { text: 'Passt so' } }])
      })

      await test.step('Am Rechner ist „Alle“ gewählt und fest', async () => {
        await togglePanel()
        const main = computer().getByRole('main')
        await byRole('button', /^Entscheidungen/, main).click()
        await byRole('navigation', 'Fragen', main)
          .getByRole('button', { name: /^Testlauf/ })
          .click()
        const chosen = byRole('radio', /Alle/, byRole('region', 'Testlauf', main))
        await expect(chosen).toBeChecked()
        await expect(chosen).toBeDisabled()
      })
    })
  })
})
