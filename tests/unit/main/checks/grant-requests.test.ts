/** Um eine Freigabe bitten (checks/11): Der Dienst hinter dem echten Tor, mit echten Checks aus Dateien im Speicher. */
import { describe, expect, it } from 'vitest'
import { readProjectChecks } from '@src/main/checks'
import { memoryFiles } from '@tests/fakes/memory-files'
import { root } from '../workflow/runs/runs-harness'
import { agent, client, LINT, SCRIPT, TREE, world } from './check-world'

describe('Bitten', () => {
  it('erteilt nichts und zeigt dem Menschen Grund, Rechte und die Dateien hinter der Fassung', async () => {
    const { request, open, states, granted } = await world()
    expect(await request()).toEqual({ request: expect.any(String) })
    expect(await granted()).toBe(false)
    expect(await states()).toEqual(['open'])
    const [shown] = await open()
    expect(shown).toMatchObject({ name: 'Lint', reason: 'Ich prüfe meinen Fix.', askers: [expect.any(String)] })
    expect(shown?.rights).toMatchObject([{ workflow: 'Lint', steps: [SCRIPT], level: 'full' }])
    expect(shown?.sources).toEqual([
      { path: LINT, after: 'title: Lint\nrun: pruefen/lint.mjs\n' },
      { path: SCRIPT, after: 'console.log(1)\n' }
    ])
    expect(shown).not.toHaveProperty('approvedAt')
  })

  it('zeigt bei einem Check aus einem Worktree dessen Dateien; die Freigabe gilt genau diesem Inhalt (checks/13)', async () => {
    const tree = memoryFiles({ [LINT]: 'title: Lint\nrun: pruefen/lint.mjs\n', [SCRIPT]: 'console.log("fix")\n' })
    const { ask, open, decide, granted } = await world(tree)
    const read = await readProjectChecks(tree, TREE)
    if ('reason' in read) throw new Error(read.reason)
    const { id, version } = read.checks[0]!.definition
    const there = { id, version, file: `${id}@${version}.published.bpmn` }
    expect(await ask('workflows.request-grant', { ...there, reason: 'Mein Fix.' })).toHaveProperty('request')
    expect((await open())[0]?.sources).toContainEqual({ path: SCRIPT, after: 'console.log("fix")\n' })
    expect(await decide('grant')).toEqual({})
    expect(await ask('workflows.effect-plan', there)).toMatchObject({ granted: true })
    expect(await granted()).toBe(false)
  })

  it('dieselbe Fassung ist eine Bitte, auch von zwei Agenten; jeder zieht nur seine zurück', async () => {
    const { ask, request, open } = await world()
    const first = await request()
    expect(await request()).toEqual(first)
    expect(await request('lint', client, 'Ich auch.')).toEqual(first)
    expect((await open()).map(({ askers }) => askers.length)).toEqual([2])
    expect(await ask('workflows.withdraw-grant-request', first)).toEqual(first)
    expect((await open()).map(({ askers }) => askers.length)).toEqual([1])
    expect(await ask('workflows.withdraw-grant-request', first)).toEqual({ reason: 'not-found' })
    expect(await ask('workflows.withdraw-grant-request', first, client)).toEqual(first)
    expect(await open()).toEqual([])
  })

  it('nimmt keinen Grund mit Zugangsdaten und keine unbekannte Fassung an', async () => {
    const { ask, versionOf, request, open } = await world()
    expect(await request('lint', agent, 'Mit https://ich:hunter2hunter2@example.org/x')).toEqual({
      reason: 'sensitive'
    })
    const gone = { ...(await versionOf('lint')), version: 'alt', reason: 'x' }
    expect(await ask('workflows.request-grant', gone)).toEqual({ reason: 'changed' })
    expect(await open()).toEqual([])
  })

  it('hat je Agent höchstens fünf offene', async () => {
    const { request, write } = await world()
    for (const name of ['a', 'b', 'c', 'd', 'e', 'f']) await write(`.minimap/checks/${name}.yaml`, `run: ${SCRIPT}\n`)
    for (const name of ['a', 'b', 'c', 'd', 'e']) expect(await request(name)).toHaveProperty('request')
    expect(await request('f')).toEqual({ reason: 'too-many-requests' })
    expect(await request('f', client)).toHaveProperty('request')
  })
})

describe('Entscheiden', () => {
  it('Freigeben erteilt die gezeigten Rechte, auch die der aufgerufenen Checks', async () => {
    const { request, open, decide, states, granted } = await world()
    await request('alles')
    const [shown] = await open()
    expect(shown?.sources.map(({ path }) => path)).toEqual(['.minimap/checks/alles.yaml', LINT, SCRIPT])
    expect(await decide('grant')).toEqual({})
    expect([await granted('alles'), await granted('lint')]).toEqual([true, true])
    expect(await states()).toEqual(['granted'])
    expect(await open()).toEqual([])
    expect(await request('lint')).toEqual({ reason: 'granted' })
  })

  it('Nicht freigeben gilt für diese Fassung; für eine geänderte darf er wieder bitten', async () => {
    const { request, decide, states, granted, write, open } = await world()
    await request()
    expect(await decide('decline')).toEqual({})
    expect(await granted()).toBe(false)
    expect(await request()).toEqual({ reason: 'declined' })
    await write(SCRIPT, 'console.log(2)\n')
    expect(await request()).toHaveProperty('request')
    expect(await states()).toEqual(['declined', 'open'])
    expect(await open()).toHaveLength(1)
  })

  it('ändert sich der Check vor der Entscheidung, verfällt die Bitte, und niemand gibt etwas frei', async () => {
    const { request, open, decide, states, write, granted } = await world()
    await request()
    const [shown] = await open()
    await write(SCRIPT, 'console.log("anders")\n')
    expect(await decide('grant', shown)).toEqual({ reason: 'not-found' })
    expect(await granted()).toBe(false)
    expect(await states()).toEqual(['expired'])
  })

  it('mit einem anderen `seen` gilt die Entscheidung nicht', async () => {
    const { request, open, decide, granted } = await world()
    await request()
    const [shown] = await open()
    expect(await decide('grant', { ...shown!, seen: 'anders' })).toEqual({ reason: 'changed' })
    expect(await granted()).toBe(false)
  })

  it('zeigt danach nur, was sich seit der letzten Freigabe änderte', async () => {
    const { request, open, decide, write } = await world()
    await request()
    await decide('grant')
    await write(SCRIPT, 'console.log(2)\n')
    await request()
    const [shown] = await open()
    expect(shown?.approvedAt).toEqual(expect.any(Number))
    expect(shown?.sources).toEqual([{ path: SCRIPT, before: 'console.log(1)\n', after: 'console.log(2)\n' }])
  })

  it('eine Freigabe im Startdialog erledigt die Bitte und merkt sich die Dateien', async () => {
    const { ask, human, request, open, states, versionOf, write } = await world()
    await request()
    const version = await versionOf('lint')
    const { plan } = (await ask('workflows.effect-plan', version)) as { plan: { permissions: { key: string }[] } }
    const right = { kind: 'version', ...version, keys: plan.permissions.map(({ key }) => key) }
    expect(await human('workflows.grant', { right })).toEqual({})
    expect(await states()).toEqual(['granted'])
    await write(SCRIPT, 'console.log(3)\n')
    await request()
    expect((await open())[0]?.sources).toMatchObject([{ before: 'console.log(1)\n' }])
  })

  it('verschweigt nicht, sondern sagt, wenn eine Datei wie ein Geheimnis aussieht; am Gerät geht sie so nicht', async () => {
    const { app, request, open, write } = await world()
    await write(
      SCRIPT,
      'const password = "hunter2hunter2"\nconst api_key = "sk-ant-api03-abcdefghijklmnopqrstuvwxyz"\n'
    )
    await request()
    const [shown] = await open()
    expect(shown?.sources.at(-1)).toEqual({ path: SCRIPT, withheld: true })
    const answer = await app.ask(root, ({ requests }) =>
      requests.decide({ request: shown!.id, seen: shown!.seen, decision: 'grant' }, true)
    )
    expect(answer).toEqual({ reason: 'incomplete' })
  })
})

it('ein Agent sieht die Bitten der anderen nicht und entscheidet keine', async () => {
  const { ask, request, states } = await world()
  await request()
  expect(await states(client)).toEqual([])
  for (const operation of ['workflows.pending-grant-requests', 'workflows.decide-grant-request'])
    expect(await ask(operation, {}), operation).toEqual({ reason: 'human-only' })
  for (const operation of ['remote.grants', 'remote.decide-grant'])
    expect(await ask(operation, {}), operation).toEqual({ reason: 'no-access' })
})
