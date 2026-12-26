/**
 * Konfiguration, Session-Vorlagen und Prüfverlauf schreiben gegen den Kern ohne Fenster mit zwei Ordnern
 * (workflow-board/81), gefragt mit der CLI: Jede Operation wirkt nur im Ordner ihres Tokens, und jeder, der dort folgt,
 * erfährt es aus dem Strom.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import type { WorkflowConfig } from '@src/shared/workflow/model'
import { run, started, useComposeFolder } from './compose-fakes'
import { project, serveFolders } from './serve-core.board.testutil'

useComposeFolder()

interface Read {
  config: WorkflowConfig
  revision: string
  source: string
}
const template = { name: 'Neu', description: '', entries: ['ticket'], defaults: [], prompt: 'Text' }
const contentsOf = (folder: string) =>
  readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name))
    .toSorted()
    .map((file) => [file, readFileSync(file, 'base64')])

it('jedes Schreiben wirkt nur im eigenen Ordner und erscheint bei jedem, der ihm folgt', async () => {
  const [folder, foreign] = [project(), project()]
  const { ask, follow } = await serveFolders([folder, foreign])
  const before = contentsOf(foreign)
  const said = async (verb: string, input: object) => {
    const answer = await ask(folder, ['board', verb, JSON.stringify(input)], foreign)
    expect(answer, verb).toMatchObject({ ok: true })
    return answer.result
  }
  const configs = [folder, folder, foreign].map((one) => follow(one, ['board', 'watch-config']))
  const templates = [folder, folder, foreign].map((one) => follow(one, ['board', 'watch-templates']))
  const first = (await configs[0]!.next(1)).result['snapshot'] as Read
  for (const one of [...configs, ...templates]) await one.next(1)

  // Lokal steht die Konfiguration nur im Profil; die Datei im Repository meldete sonst schon ihr Wächter.
  const config = { ...first.config, epics: [{ id: 'welt', title: 'Welt', description: '', features: [] }] }
  const local = await said('save-config', { config, revision: first.revision })
  expect(local).toMatchObject({ source: 'local' })
  for (const one of configs.slice(0, 2))
    expect((await one.next(2)).result['change']).toMatchObject({
      ...{ config: { epics: [{ id: 'welt' }] }, revision: local['revision'] }
    })
  expect(existsSync(join(folder, '.minimap'))).toBe(false)

  const stored = await said('store-config-in-repo', {})
  for (const one of configs.slice(0, 2))
    expect((await one.next(3)).result['change']).toMatchObject({ source: 'repo', revision: stored['revision'] })
  expect(JSON.parse(readFileSync(join(folder, '.minimap/workflow.json'), 'utf8'))).toMatchObject({
    ...{ version: 1, epics: [{ id: 'welt' }] }
  })

  const made = await said('save-template', { id: 'neu', template })
  for (const one of templates.slice(0, 2))
    expect((await one.next(2)).result['change']).toMatchObject({ repo: [{ id: 'neu', hash: made['revision'] }] })
  await said('delete-template', { id: 'neu', revision: made['revision'] })
  for (const one of templates.slice(0, 2)) expect((await one.next(3)).result['change']).toMatchObject({ repo: [] })
  await said('seed-templates', {})
  for (const one of templates.slice(0, 2))
    expect(JSON.stringify((await one.next(4)).result['change'])).toContain('"origin":"repo"')

  expect(await said('set-review-history', { enabled: true })).toEqual({ enabled: true, events: [] })
  expect((await ask(foreign, ['board', 'review-history'])).result).toEqual({ enabled: false, events: [] })
  // Wer dem anderen Ordner folgt, hört nichts, und keine Datei dort ist anders.
  for (const one of [configs[2]!, templates[2]!]) expect(one.lines).toHaveLength(1)
  expect(contentsOf(foreign)).toEqual(before)
  for (const one of [...configs, ...templates]) await one.stop()
  expect(started.order).not.toContain('fenster.start')
}, 30_000)

it('eine Vorlage im Profil schreibt keine CLI, auch nicht mit „Steuern“', async () => {
  const folder = project()
  const { ask } = await serveFolders([folder])
  const inputs = [
    ['save-local-template', { id: 'neu', template }],
    ['delete-local-template', { id: 'neu', revision: 'a' }],
    ['seed-local-templates', {}]
  ] as const
  for (const [verb, input] of inputs)
    expect(await ask(folder, ['board', verb, JSON.stringify(input)]), verb).toMatchObject({ ok: false })
  expect(existsSync(join(run.folder, 'templates'))).toBe(false)
}, 20_000)

it('mit „Sehen“ richtet niemand etwas ein', async () => {
  const folder = project()
  const before = contentsOf(folder)
  const { ask } = await serveFolders([folder], { level: 'see' })
  const inputs = [
    ['store-config-in-repo', {}],
    ['save-template', { id: 'neu', template }],
    ['seed-templates', {}],
    ['set-review-history', { enabled: true }]
  ] as const
  for (const [verb, input] of inputs)
    expect((await ask(folder, ['board', verb, JSON.stringify(input)])).reason, verb).toBe('access-pending')
  expect(contentsOf(folder)).toEqual(before)
}, 20_000)
