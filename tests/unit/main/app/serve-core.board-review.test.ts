/**
 * Die Prüfung eines Tickets lesen, gegen den Kern ohne Fenster mit zwei Ordnern (workflow-board/79): Jede Operation
 * antwortet mit dem, was zum eigenen Ordner gespeichert ist, auch wenn beide ein gleichnamiges Ticket haben.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { beforeEach, expect, it } from 'vitest'
import { nodeGitFiles } from '@src/main/adapters/node-files/git-files'
import { createAppData } from '@src/main/adapters/app-data'
import { inboxHost } from '@src/main/adapters/app-data/inbox-host'
import { jsonReviews } from '@src/main/adapters/app-data/review-profile'
import { absolutePath } from '@src/shared/brands'
import { ASSET_ID, HEAD, LOG_ID, RETURN_ID, reviewedTicket } from '@tests/support/reviewed-ticket'
import type { AppParts } from '@src/main/app/app-parts'
import { parts, run, started, useComposeFolder } from './compose-fakes'
import { project, serveFolders } from './serve-core.board.testutil'

useComposeFolder()

const TICKET = '.scratch/terminal/issues/20-pruefen.md'

/** Ein Projekt mit einem geprüften Ticket; was die App dazu merkt, steht im gemeinsamen Profil. */
function reviewed(name: string) {
  const folder = project()
  const ticket = reviewedTicket(TICKET, name)
  for (const [path, content] of Object.entries(ticket.files)) {
    mkdirSync(join(folder, path, '..'), { recursive: true })
    writeFileSync(join(folder, path), content)
  }
  const profile = jsonReviews(createAppData((file) => join(run.folder, file)))
  ticket.save(profile, absolutePath(folder))
  return { folder, name, ...ticket }
}

/** Unter welchem Ordner die Notizen liegen, sagt die Inbox: ihre echte Zuordnung, ohne die Wahl eines Besitzers. */
function withInbox(): Partial<AppParts> {
  const { pluginPorts } = parts()
  return {
    gitFiles: nodeGitFiles as never,
    pluginPorts: {
      ...pluginPorts,
      inboxHost: (file) => ({
        ...inboxHost(file),
        elect: async () => ({
          value: { owner: true, connect: async () => ({ reason: 'unavailable' }), dispose: async () => {} }
        })
      })
    }
  }
}

let projects: [ReturnType<typeof reviewed>, ReturnType<typeof reviewed>]
beforeEach(() => {
  projects = [reviewed('Eins'), reviewed('Zweites')]
})

it('jede Antwort gehört zum Ordner des Tokens, ohne ein Fenster', async () => {
  const { ask } = await serveFolders(
    projects.map(({ folder }) => folder),
    { over: withInbox() }
  )
  for (const { folder, name, image, log, design, scope } of projects) {
    const said = async (verb: string, input: object = {}) => {
      const answer = await ask(folder, ['board', verb, JSON.stringify({ ticket: TICKET, ...input })])
      expect(answer, verb).toMatchObject({ ok: true })
      return answer.result
    }
    expect(await said('point-evidence')).toMatchObject({ entries: [{ text: name, files: [{ id: ASSET_ID }, {}] }] })
    expect(await said('point-asset', { id: ASSET_ID })).toEqual({
      ...{ mimeType: 'image/png', size: image.byteLength, data: Buffer.from(image).toString('base64') }
    })
    expect(await said('point-asset', { id: LOG_ID })).toEqual({
      ...{ mimeType: 'application/octet-stream', size: log.byteLength, data: Buffer.from(log).toString('base64') }
    })
    expect(await said('extra-choices', scope)).toMatchObject({ choices: [{ path: `${name}.ts` }] })
    expect(await said('return-history')).toMatchObject({ entries: [{ id: RETURN_ID, action: { task: name } }] })
    expect(await said('runbook')).toMatchObject({ steps: [{ name }] })
    expect(await said('review-notes')).toMatchObject({ notes: [{ text: name }] })
    expect(await said('review-design')).toMatchObject({ design: { path: design } })
    expect(await said('assignment')).toMatchObject({ original: { title: name }, current: { title: name } })
    // `idle` statt `unavailable`: Die unabhängige Prüfung des Kerns ist verbunden, auch ohne Fenster.
    expect(await said('independent-review')).toEqual({ enabled: false, state: 'idle', head: null, report: null })
    // Den Worktree der Rückgabe gibt es hier nicht; dann ist nichts vergleichbar.
    expect(await said('recheck-files', { id: RETURN_ID, head: HEAD })).toEqual({ files: null })
  }
  expect(started.order).not.toContain('fenster.start')
}, 20_000)

it('ein Pfad, der kein Ticket dieses Boards ist, nennt einen Grund oder nichts', async () => {
  const [{ folder }, other] = projects
  const { ask } = await serveFolders([folder], { over: withInbox() })
  const outside = join(other.folder, TICKET)
  const reasonOf = async (verb: string, input: object = {}) =>
    (await ask(folder, ['board', verb, JSON.stringify({ ticket: outside, ...input })])).reason
  expect(await reasonOf('point-evidence')).toBe('invalid')
  expect(await reasonOf('point-asset', { id: ASSET_ID })).toBe('invalid')
  expect(await reasonOf('runbook')).toBe('unavailable')
  expect(await reasonOf('review-notes')).toBe('invalid')
  expect(await reasonOf('return-history')).toBe('unavailable')
  const nothing = await ask(folder, ['board', 'assignment', JSON.stringify({ ticket: outside })])
  expect(nothing.result).toEqual({ original: null, current: null })
})
