/** Job 12, Weg 12. Nach abgelehntem Versand bleibt der ganze Auftrag bis zur eigenen Korrektur erhalten. */
import { createHash } from 'node:crypto'
import { readFile, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { host } from '../../support/driver.mjs'
import { byRole, e2eRoot, expect, inPage, restartApp, test } from '../../support/harness.mjs'
import { nativeChats, removeNativeChats } from '../../support/native-chats.mjs'
import { nordlicht } from '../../support/nordlicht.mjs'
import { goTo } from '../../support/shared.mjs'
import {
  group,
  outlineEntry,
  selectNamed,
  settingsButton,
  useStartState as useSettings
} from '../16-minimap-einstellen/ausgangslage.mjs'
import { useStartState } from './ausgangslage.mjs'

const env = { MINIMAP_E2E_MAIL: '1', MINIMAP_E2E_REFERENCES: '1' }
const profile = join(e2eRoot, 'profile')
const origin = 'Vorgespräch'
const target = 'Notizen vergleichen'
const goal = 'Vergleiche die Fristen in den Notizen.'
const greeting = 'Begrüße mich'
const quote = 'Hallo'
const request = 'Prüfe die Notizen'
const answer = 'Notizen geprüft'
const notes = Array.from({ length: 49 }, (_, index) => `notiz-${index + 1}.txt`)
const kept = notes.slice(1)
const files = (names) => names.map((entry) => ({ kind: 'file', entry }))
const base = 'minimap-work-context.md'
const sent = [...files(kept), { kind: 'quote', text: quote }, { kind: 'attachment', name: base }]
const first = { prompt: greeting, references: [] }
const second = { prompt: request, references: sent }
const contents = [
  ...kept.map((name, index) => ({ index, text: 'Frist für ' + name })),
  // Das Zitat an Position 48 steht schon im Verweis. Der Grundkontext folgt an Position 49.
  { index: 49, text: `# ${target} · V1\n\n## Ziel und Beschreibung\n${goal}\n` }
]
const main = () => byRole('main', 'Hauptbereich')
const composer = () => byRole('textbox', 'Nachricht', main())
const conversation = () => byRole('region', 'Gespräch', main())
// Im Artikel der Antwort steht ein eigener, unbenannter Markdown-Artikel.
const turns = () => conversation().getByRole('article', { name: /^(Du|Codex)$/ })
const selected = () => byRole('group', 'Für diese Nachricht', main())
const send = () => byRole('button', 'Mit Kontext senden', main())

/** Je Aufruf des Ersatzanbieters eine Zeile, über beide Neustarts hinweg. */
async function expectStarts(...turns) {
  const starts = await readFile(join(profile, 'reference-starts'), 'utf8')
  const expected = turns.map(({ prompt, references, contents = [] }) =>
    createHash('sha256')
      .update(JSON.stringify([prompt, references, contents]))
      .digest('hex')
  )
  expect(starts.trimEnd().split('\n')).toEqual(expected)
}

async function chat() {
  const entries = await nativeChats('mail-')
  expect(entries).toHaveLength(1)
  return entries[0]
}

/** Auch noch offene Vormerkungen stehen in den Verwendungen des Chats. */
async function bindings(sessionId) {
  const reply = await inPage(() => window.minimap.workContexts.sessions())
  expect(reply).toHaveProperty('value')
  const links = reply.value.links.filter((link) => link.session === sessionId)
  const targetId = links.find((link) => link.role === 'target')?.contextId
  expect(targetId).toBeTruthy()
  const access = await inPage((id) => window.minimap.workContexts.access({ id }), targetId)
  expect(access).toHaveProperty('value')
  return {
    links,
    grants: access.value.grants,
    uses: reply.value.uses.filter((use) => use.session === sessionId)
  }
}

async function expectDraft(names) {
  await expect(composer()).toHaveValue(request)
  await expect(byRole('button', 'Antwortbezug entfernen', main())).toBeVisible()
  // Dasselbe „Hallo“ steht einmal im Verlauf und einmal als Zitat an der Eingabe.
  await expect(main().getByText(quote, { exact: true }).filter({ visible: true })).toHaveCount(2)
  await expect(selected()).toBeVisible()
  await expect(selected().getByRole('button')).toHaveCount(names.length)
  const labels = await selected()
    .getByRole('button')
    .evaluateAll((buttons) => buttons.map((b) => b.getAttribute('aria-label')))
  expect(labels).toEqual(names.map((name) => 'Bezug entfernen · ' + name))
  await expect(main().getByText('Angehängt · Noch nicht gesendet', { exact: true })).toBeVisible()
  await expect(send()).toBeEnabled()
  await expect
    .poll(async () => (await chat()).draft)
    .toMatchObject({
      text: request,
      quote,
      references: files(names),
      items: []
    })
}

async function expectUnsent(sessionId, selection) {
  await expectDraft(notes)
  await expect(turns()).toHaveCount(2)
  await expect(turns()).toContainText([greeting, quote])
  expect((await chat()).conversation.history).toMatchObject([first])
  expect(await bindings(sessionId)).toEqual(selection)
}

async function expectDelivered(sessionId, targetId) {
  const messages = turns()
  await expect(messages).toHaveCount(4)
  await expect(messages).toContainText([greeting, quote, request, answer])
  const list = byRole('list', 'Mitgesendete Bezüge', messages.nth(2))
  await expect(list).toBeVisible()
  await expect(list.getByRole('listitem')).toHaveText([...kept, 'Zitat · ' + quote, 'Externer Anhang · ' + base])
  await expect(composer()).toHaveValue('')
  await expect(main().getByText(target + ' · Verwendet · V1', { exact: true })).toBeVisible()
  const { conversation: stored } = await chat()
  expect(stored.snapshot.sessionId).toBe(sessionId)
  expect(stored.history).toMatchObject([first, second])
  const { uses, grants } = await bindings(sessionId)
  expect(grants).toMatchObject([
    { scope: 'session', use: 'target', session: sessionId, instance: 'codex', agent: 'codex', account: 'local' }
  ])
  expect(grants[0]).not.toHaveProperty('revoked')
  expect(uses).toMatchObject([
    { contextId: targetId, commandId: stored.history[1].commandId, revision: 1, outcome: 'sent' }
  ])
  await expectStarts(first, { ...second, contents })
  return grants
}

/** Über den Arbeitsstand wieder öffnen, auch wenn vorher ein anderer Tab vorn war. */
async function openFromTarget() {
  await goTo('workContexts')
  const overview = byRole('list', 'Arbeitsstände des Projekts', main())
  await overview.getByRole('button').filter({ hasText: target }).click()
  await expect(byRole('heading', target)).toBeVisible()
  await byRole('button', 'Sessions', byRole('group', 'Ansicht', main())).click()
  const sessions = byRole('region', 'Sessions zu diesem Arbeitsstand', main())
  await byRole('button', / in Hauptansicht öffnen$/, sessions).click()
  await expect(composer()).toBeVisible()
}

async function createContext(title, text = '') {
  await byRole('button', 'Arbeitsstand anlegen').click()
  const dialog = byRole('dialog', 'Arbeitsstand anlegen')
  await byRole('textbox', 'Name des Arbeitsstands', dialog).fill(title)
  if (text) await byRole('textbox', 'Ziel und Beschreibung', dialog).fill(text)
  await byRole('button', 'Anlegen', dialog).click()
  await expect(byRole('heading', title, main())).toBeVisible()
  const list = await inPage(() => window.minimap.workContexts.list())
  const created = list.value.filter((row) => row.title === title)
  expect(created).toHaveLength(1)
  return created[0].id
}

nordlicht(({ restartAndOpenProject }) => {
  test.describe('Nichts verlieren › Chat mit zu vielen Verweisen korrigieren', () => {
    const { make } = useStartState()
    useSettings()
    const created = new Set()

    test.afterEach(async () => {
      try {
        for (const id of created) {
          const removed = await inPage(async (id) => {
            const api = window.minimap.workContextDeletion
            const scope = await api.scope({ id })
            if ('reason' in scope) return scope
            return api.remove({ id, scope: scope.value })
          }, id)
          expect(removed).toEqual({ value: true })
        }
      } finally {
        created.clear()
        await restartApp({
          whileClosed: async () => {
            await removeNativeChats('mail-')
            for (const file of [
              'reference-starts',
              'references-work-contexts.sqlite',
              'references-work-contexts.sqlite-wal',
              'references-work-contexts.sqlite-shm',
              'references-work-contexts.sqlite.removals.json',
              'mail-layouts.json',
              'mail-native-owner-options.json',
              'mail-native-command-receipts.json'
            ]) {
              await rm(join(profile, file), { force: true })
            }
          }
        })
      }
    })

    // Das Codex-Ersatzkonto nimmt Dateien und Anhänge an und zählt jeden Start (mail-provider.ts).
    // 1. In Nordlicht „Codex · Chat“ wählen → die Vorgabe ist gespeichert.
    // 2. Zwei Arbeitsstände anlegen → einer mit Ziel, einer ohne.
    // 3. Im leeren Stand „Neue Session“, in den Workspace verschieben und „Begrüße mich“ senden → „Hallo“.
    // 4. „Antworten“, „Prüfe die Notizen“ schreiben und 49 Dateien wählen → Zitat und Dateien stehen am Text.
    // 5. Schreibziel wechseln → der Grundkontext ist angehängt, der Entwurf gesichert.
    // 6. „Mit Kontext senden“ → Hinweis auf 51 statt 50, Entwurf unverändert, kein weiterer Start.
    // 7. App beenden und neu starten, Chat öffnen → der Auftrag wartet unverändert auf den eigenen Klick.
    // 8. Eine Datei entfernen → 48 Dateien bleiben, das Zitat und der Grundkontext auch.
    // 9. „Mit Kontext senden“ → zweite Antwort und genau ein weiterer Start mit 50 Verweisen.
    // 10. Wieder beenden und neu starten, Chat öffnen → beide Runden und alle 50 Verweise sind da.
    test('Der Entwurf mit 51 Verweisen bleibt erhalten, die Korrektur mit 50 steht einmal im Verlauf', async () => {
      await test.step('In Nordlicht Codex als Standard für Chats wählen', async () => {
        await Promise.all(notes.map((name) => make(name, 'Frist für ' + name)))
        await restartAndOpenProject({ env })
        await settingsButton().click()
        await outlineEntry('Anbieter').click()
        const primary = selectNamed('Standard-Anbieter\\s*Alle Ordner', group('Anbieter / Vorgaben'))
        await primary.selectOption({ label: 'Codex · Chat' })
        await expect
          .poll(() => inPage(() => window.minimap.providers.preferences()))
          .toMatchObject({
            value: { primary: { instanceId: 'codex', kind: 'native' } }
          })
      })

      const targetId = await test.step('Arbeitsstand mit Ziel und leeren Ausgangsstand anlegen', async () => {
        await goTo('workContexts')
        const id = await createContext(target, goal)
        created.add(id)
        await expect(byRole('region', 'Ziel und Beschreibung')).toContainText(goal)
        created.add(await createContext(origin))
        await expect(byRole('region', 'Ziel und Beschreibung')).toContainText('Noch kein Eintrag')
        return id
      })

      const sessionId = await test.step('Im leeren Stand einen Chat öffnen und die Begrüßung senden', async () => {
        await byRole('button', 'Neue Session', main()).click()
        // Im Workspace schickt der Chat die aktuelle Seite nicht als zusätzlichen Verweis mit.
        await byRole('button', 'In den Workspace verschieben').click()
        await expect(main().getByText(origin + ' · Ohne Kontext', { exact: true })).toBeVisible()
        await composer().fill(greeting)
        await byRole('button', 'Senden', main()).click()
        await expect(conversation().getByText(quote, { exact: true })).toBeVisible()
        await expectStarts(first)
        return (await chat()).conversation.snapshot.sessionId
      })

      await test.step('Antwort zitieren, Auftrag schreiben und 49 Projektdateien einzeln auswählen', async () => {
        const reply = conversation().getByRole('article', { name: 'Codex', exact: true }).filter({ hasText: quote })
        await reply.hover()
        await byRole('button', 'Antworten', reply).click()
        await expect(byRole('button', 'Antwortbezug entfernen', main())).toBeVisible()
        await composer().fill(request)
        for (const name of notes) {
          await byRole('button', 'Datei hinzufügen', main()).click()
          await byRole('searchbox', 'Dateien suchen').fill(name)
          await byRole('option', name, byRole('listbox', 'Dateien')).click()
        }
        await expect(selected().getByRole('button')).toHaveCount(49)
      })

      const selection = await test.step('Schreibziel wechseln und den ungesendeten Kontext prüfen', async () => {
        await byRole('button', 'Schreibziel wechseln', main()).click()
        await byRole('button', target, byRole('group', 'Schreibziel wechseln')).click()
        await expectDraft(notes)
        await main().getByText('Grundkontext ansehen', { exact: true }).click()
        await expect(main().getByText(goal).filter({ visible: true })).toBeVisible()
        await main().getByText('Grundkontext ansehen', { exact: true }).click()
        const prepared = await bindings(sessionId)
        expect(prepared.links).toMatchObject([
          { origin: true, role: 'none' },
          { contextId: targetId, role: 'target', attached: { revision: 1 } }
        ])
        expect(prepared.uses).toEqual([])
        expect(prepared.grants).toEqual([])
        return prepared
      })

      await test.step('51 Verweise werden vor dem Versand abgelehnt', async () => {
        await send().click()
        const warning = main()
          .getByRole('alert')
          .filter({ hasText: 'Dieser Auftrag enthält 51 Verweise, zulässig sind höchstens 50.' })
        // Auch wenn der Hinweis ausbleibt, muss ein irrtümlicher Start im Bericht stehen.
        await expect.soft(warning).toBeVisible()
        await expectStarts(first)
        await expectUnsent(sessionId, selection)
      })

      await test.step('Nach dem Neustart ist der Entwurf ungesendet und vollständig', async () => {
        await host.quit()
        await restartAndOpenProject({ env, afterExit: 'clean' })
        await openFromTarget()
        await expectUnsent(sessionId, selection)
        await expectStarts(first)
      })

      await test.step('Einen Dateiverweis entfernen', async () => {
        await byRole('button', 'Bezug entfernen · ' + notes[0], selected()).click()
        await expectDraft(kept)
        expect(sent).toHaveLength(50)
        await expectStarts(first)
      })

      const granted = await test.step('Den korrigierten Auftrag selbst senden', async () => {
        await send().click()
        await expect(conversation().getByText(answer, { exact: true })).toBeVisible()
        return expectDelivered(sessionId, targetId)
      })

      await test.step('Nach erneutem Neustart stehen beide Runden mit allen Verweisen im Chat', async () => {
        await host.quit()
        await restartAndOpenProject({ env, afterExit: 'clean' })
        await openFromTarget()
        await expect(conversation().getByText(answer, { exact: true })).toBeVisible()
        expect(await expectDelivered(sessionId, targetId)).toEqual(granted)
      })
    })
  })
})
