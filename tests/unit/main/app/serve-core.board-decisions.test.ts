/**
 * Über Tickets entscheiden im Kern ohne Fenster mit zwei Ordnern (workflow-board/86): Die CLI erreicht keine der
 * Operationen, und was der Mensch entscheidet, wirkt nur in seinem Ordner. Der Schalter der unabhängigen Prüfung liegt im
 * Profil, nie im Projekt; ist die Datei dort nicht lesbar, gilt „aus“ (E132, E133).
 */
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { expect, it, vi } from 'vitest'
import { sha256OfText } from '@src/main/adapters/node-hash'
import type * as EnvironmentModule from '@src/main/environment'
import type { EnvironmentServices } from '@src/main/ports/environment-services'
import { absolutePath } from '@src/shared/brands'
import { decisionExamples } from '@tests/support/decision-examples'
import { gateOfBoard } from '@tests/support/window-operations'
import { run, started, useComposeFolder } from './compose-fakes'
import { withReviewInbox } from './serve-core.board-review.testutil'
import { project, serveFolders } from './serve-core.board.testutil'

const built = vi.hoisted((): { services?: EnvironmentServices } => ({}))
vi.mock('@src/main/environment', async (original) => {
  const real = await original<typeof EnvironmentModule>()
  const createEnvironmentServices: typeof real.createEnvironmentServices = (given) => {
    const services = real.createEnvironmentServices(given)
    built.services = services as unknown as EnvironmentServices
    return services
  }
  return { ...real, createEnvironmentServices }
})

useComposeFolder()

const TICKET = '.scratch/alpha/issues/01-fertig.md'
const TEXT = '---\nstage: verify\n---\n\n# 01: Fertig\n\n**Type:** task\n\n**Status:** ready-for-agent\n'
const SPEC = '.scratch/alpha/spec.md'
const AT = { ticket: TICKET, revision: sha256OfText(TEXT) }
const EXAMPLES: Readonly<Record<string, object>> = decisionExamples(AT)

const write = (folder: string, path: string, text: string) => {
  mkdirSync(dirname(join(folder, path)), { recursive: true })
  writeFileSync(join(folder, path), text)
}
const read = (folder: string, path: string) => readFileSync(join(folder, path), 'utf8')
const contentsOf = (folder: string) =>
  readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name))
    .toSorted()
    .map((file) => [file, readFileSync(file, 'base64')])

function decided() {
  const folder = project()
  write(folder, TICKET, TEXT)
  write(folder, SPEC, '# Alpha\n')
  return folder
}
/** Der Besitzer am Tor über den Diensten dieses Kerns; ein Fenster gibt es nicht. */
const human = async (folder: string, operation: string, input: object = EXAMPLES[operation]!) => {
  if (!built.services) throw new Error('Der Zusammenbau hat keinen Auflöser gebaut.')
  const caller = { kind: 'owner', environment: absolutePath(folder) } as const
  const answer = await gateOfBoard(built.services).forWindow.answer({ operation, caller, input })
  return 'value' in answer ? answer.value : { reason: answer.reason }
}

it('die CLI bekommt human-only, der Mensch entscheidet nur in seinem Ordner', async () => {
  const [own, foreign] = [decided(), decided()]
  const { ask } = await serveFolders([own, foreign], { over: withReviewInbox() })
  const before = [contentsOf(own), contentsOf(foreign)]
  for (const [operation, input] of Object.entries(EXAMPLES))
    expect(await ask(own, [...operation.split('.'), JSON.stringify(input)]), operation).toMatchObject({
      ...{ ok: false, reason: 'human-only' }
    })
  expect([contentsOf(own), contentsOf(foreign)]).toEqual(before)

  for (const mark of ['autopilot', 'fastlane']) {
    expect(await human(own, `board.set-feature-${mark}`)).toMatchObject({ features: [{ feature: 'alpha' }] })
    expect(read(own, SPEC)).toContain(`${mark}: true`)
  }
  expect(await human(own, 'board.quick-accept-ticket')).toEqual({ reason: 'not-verified' })
  expect(await human(own, 'board.adopt-independent-review')).toEqual({ reason: 'review-changed' })
  expect(await human(own, 'board.decide-ticket')).toMatchObject({ status: 'resolved', handedOff: true })
  expect(read(own, TICKET)).toContain('**Status:** resolved')
  expect(contentsOf(foreign)).toEqual(before[1])
  expect(started.order).not.toContain('fenster.start')
}, 30_000)

it('der Schalter liegt im Profil und gilt je Ordner; eine Datei im Projekt zählt nicht, eine unlesbare heißt aus', async () => {
  const [own, foreign] = [decided(), decided()]
  const { ask } = await serveFolders([own, foreign], { over: withReviewInbox() })
  const enabled = async (folder: string) =>
    (await ask(folder, ['board', 'independent-review', JSON.stringify({ ticket: TICKET })])).result['enabled']
  // Was ein Projekt mitbringt, schaltet nichts ein.
  for (const place of ['independent-reviews.json', '.minimap/independent-reviews.json'])
    write(own, place, JSON.stringify({ version: 1, [own]: true }))
  expect(await enabled(own)).toBe(false)
  const before = contentsOf(own)
  expect(await human(own, 'board.set-independent-review')).toEqual({ enabled: true })
  expect([await enabled(own), await enabled(foreign)]).toEqual([true, false])
  expect(contentsOf(own)).toEqual(before)
  expect(JSON.parse(read(run.folder, 'independent-reviews.json'))).toMatchObject({ [own]: true })

  write(run.folder, 'independent-reviews.json', '{ kaputt')
  // Der Schalter gilt höchstens eine halbe Sekunde aus dem Gedächtnis.
  await vi.waitFor(async () => expect(await enabled(own)).toBe(false), { timeout: 3_000 })
  expect(await human(own, 'board.set-independent-review')).toEqual({ reason: 'switch-unreadable' })
  expect(read(run.folder, 'independent-reviews.json')).toBe('{ kaputt')
}, 30_000)
