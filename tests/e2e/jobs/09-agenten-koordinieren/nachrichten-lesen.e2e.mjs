// Job 09 „Agenten koordinieren“, Use Case 1 (job.md). Der Chat kommt von außen, wie ihn ein Agent schreibt.
import { cp } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { byRole, expect, test } from '../../support/harness.mjs'
import { nordlicht } from '../../support/nordlicht.mjs'
import { useStartState, chatRoot, chatRow, conversation, openInbox, showAll } from './ausgangslage.mjs'

const id = 'c7214167-1c9a-4203-8f5c-f945d169af2d'
const fixture = fileURLToPath(new URL(`../../../../fixtures/agent-inbox/${id}`, import.meta.url))
const title = 'Projektübergabe'

nordlicht(({ openProject }) => {
  test.describe('Agenten koordinieren › Nachrichten der Agenten lesen', () => {
    useStartState()

    test('Ein Chat von außen steht ohne Neuladen in der Inbox und öffnet sich mit Details', async () => {
      await test.step('Umgebung Nordlicht öffnen, Inbox', async () => {
        await openProject()
        await openInbox()
        await expect(chatRow(title)).toHaveCount(0)
      })

      await test.step('Ein Agent legt den Chat „Projektübergabe“ in .minimap/chats an', async () => {
        await cp(fixture, join(chatRoot, id), { recursive: true })
        await showAll({ arrived: true })
        await expect(chatRow(title)).toBeVisible()
      })

      await test.step('Chat öffnen', async () => {
        await chatRow(title).click()
        await expect(byRole('heading', title, conversation(title))).toBeVisible()
      })

      await test.step('„Details“', async () => {
        await byRole('button', 'Details', conversation(title)).click()
        await expect(byRole('complementary', 'Details')).toBeVisible()
      })

      await test.step('„Details schließen“', async () => {
        await byRole('button', 'Details schließen').click()
        await expect(byRole('complementary', 'Details')).toBeHidden()
      })
    })
  })
})
