/** Epics und Features vom Handy ordnen (remote-control/327), am echten Board über `.minimap/workflow.json`. */
import { expect, it } from 'vitest'
import { backlogRanking, revisedConfig, workflowDefaults } from '@src/main/workflow'
import { absolutePath } from '@src/shared/brands'
import type { RemoteRanking } from '@src/shared/remote/ranking'
import { REPO_CONFIG_PATH } from '@src/shared/workflow/model'
import { boardParts } from '@tests/fakes/agent-board'
import { memoryFiles } from '@tests/fakes/memory-files'

const root = absolutePath('/umgebung')
const yes = () => true
const spec = (epic?: string, rest = '') => `---\n${epic ? `epic: "${epic}"` : 'type: "x"'}\n---\n\n# Titel\n${rest}`

async function setup() {
  const epic = (id: string, features: string[]) => ({ id, title: id, description: '', features })
  const config = {
    ...workflowDefaults('de'),
    epics: [epic('bau', ['a', 'fremd', 'b', 'c']), epic('still', []), epic('netz', ['n'])]
  }
  const files = memoryFiles({
    '.minimap/workflow.json': JSON.stringify(config),
    '.scratch/a/spec.md': spec('bau'),
    '.scratch/b/spec.md': spec('bau', '\n**Status:** sunset\n'),
    '.scratch/c/spec.md': spec('bau'),
    '.scratch/n/spec.md': spec('netz'),
    '.scratch/ohne/spec.md': spec(),
    '.scratch/neu/spec.md': spec('unbekannt')
  })
  const parts = boardParts(files)
  const rank = backlogRanking(parts as never)
  const now = () => revisedConfig(parts as never, root)
  const order = async (part: Pick<RemoteRanking, 'kind' | 'id' | 'spot'>, authorized = yes) =>
    rank(root, { ...part, revision: (await now()).revision }, authorized)
  const text = () => files.readText(root, REPO_CONFIG_PATH)
  const lists = async () => (await now()).config.epics.map(({ id, features }) => `${id}: ${features.join(' ')}`)
  return { files, rank, now, order, text, lists }
}
const feature = (id: string, spot: RemoteRanking['spot']) => ({ kind: 'feature' as const, id, spot })
const epic = (id: string, spot: RemoteRanking['spot']) => ({ kind: 'epic' as const, id, spot })

it('ordnet Features in ihrem Epic und Epics untereinander; was hier fehlt oder eingestellt ist, bleibt in der Liste', async () => {
  const { order, now, lists } = await setup()
  expect(await order(feature('c', { how: 'before', at: 'a' }))).toEqual({ revision: (await now()).revision })
  expect((await lists())[0]).toMatch(/^bau: c .*a/)
  expect((await lists())[0]!.split(' ').slice(1).toSorted()).toEqual(['a', 'b', 'c', 'fremd'])
  await order(epic('netz', { how: 'top' }))
  await order(epic('bau', { how: 'after', at: 'still' }))
  expect((await lists()).map((one) => one.split(':')[0])).toEqual(['netz', 'still', 'bau'])
})

it.each([
  ['ein Feature neben eines aus einem anderen Epic', feature('a', { how: 'before', at: 'n' })],
  ['ein Feature ohne Epic', feature('ohne', { how: 'top' })],
  ['ein Feature eines Epics ohne Eintrag', feature('neu', { how: 'top' })],
  ['ein Epic ohne Eintrag', epic('unbekannt', { how: 'top' })],
  ['ein Epic neben ein Feature', epic('bau', { how: 'after', at: 'n' })],
  ['etwas Unbekanntes', feature('weg', { how: 'top' })]
])('ordnet %s nicht und schreibt nichts', async (_name, move) => {
  const { order, text } = await setup()
  const before = await text()
  expect(await order(move)).toEqual({ reason: 'gone' })
  expect(await text()).toEqual(before)
})

it('nimmt genau den letzten Schritt zurück, einmal', async () => {
  const { order, lists } = await setup()
  await order(epic('netz', { how: 'top' }))
  const between = await lists()
  await order(feature('c', { how: 'top' }))
  expect(await order(feature('c', { how: 'back' }))).toHaveProperty('revision')
  expect(await lists()).toEqual(between)
  expect(await order(feature('c', { how: 'back' }))).toEqual({ reason: 'changed' })
})

it('überschreibt nichts, wenn sich die Datei seitdem änderte, auch nicht mit „Rückgängig“', async () => {
  const { files, rank, now, order, text } = await setup()
  const { revision: seen } = await now()
  const change = async () => {
    const read = await files.readText(root, REPO_CONFIG_PATH)
    if ('reason' in read) throw new Error(read.reason)
    await files.writeText(root, REPO_CONFIG_PATH, JSON.stringify({ ...JSON.parse(read.text), prompt: 'anders' }), 'any')
  }
  const step = await order(epic('netz', { how: 'top' }))
  await change()
  const other = await text()
  const stale = 'revision' in step ? step.revision : ''
  expect(await rank(root, { ...feature('c', { how: 'top' }), revision: seen }, yes)).toEqual({ reason: 'changed' })
  expect(await rank(root, { ...epic('netz', { how: 'back' }), revision: stale }, yes)).toEqual({ reason: 'changed' })
  // Auch wer den neuen Stand schon kennt, nimmt damit nicht zurück, was ein anderer schrieb.
  expect(await order(epic('netz', { how: 'back' }))).toEqual({ reason: 'changed' })
  expect(await text()).toEqual(other)
})

it('schreibt nicht, wenn das Recht des Geräts währenddessen endete', async () => {
  const { order, text } = await setup()
  const before = await text()
  expect(await order(epic('netz', { how: 'top' }), () => false)).toEqual({ reason: 'gone' })
  expect(await text()).toEqual(before)
})
