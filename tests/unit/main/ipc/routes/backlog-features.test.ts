// Was das Board dem Backlog am Handy über seine Features sagt (remote-control/325).
import { expect, it, vi } from 'vitest'
import { backlogFeatures } from '@src/main/ipc/routes/backlog-features'
import { workflowDefaults } from '@src/main/workflow'
import { absolutePath } from '@src/shared/brands'
import { boardParts } from '@tests/fakes/agent-board'
import { memoryFiles } from '@tests/fakes/memory-files'
import { sid } from '@tests/fakes/session-id'

const root = absolutePath('/repo')
const ticket = (status: string, matter = '') =>
  `${matter && `---\n${matter}\n---\n\n`}# 01: Etwas\n\n**Status:** ${status}\n`

function setup() {
  const parts = boardParts(
    memoryFiles({
      '.scratch/export/spec.md': `---\nepic: "bau"\nsessions: ["${sid('am-feature')}"]\n---\n\n# Export\n`,
      '.scratch/export/issues/01-a.md': ticket('ready-for-agent', `sessions: ["${sid('am-ticket')}"]`),
      '.scratch/export/issues/02-b.md': ticket('needs-triage'),
      '.scratch/export/issues/03-c.md': ticket('ready-for-agent', 'stage: verify'),
      '.scratch/export/issues/04-d.md': ticket('resolved'),
      '.scratch/suche/spec.md': '---\nepic: "bau"\n---\n\n# Suche\n',
      '.scratch/karten/spec.md': '---\nepic: "unbekannt"\n---\n\n# Karten\n',
      '.scratch/alt/spec.md': '# Alt\n\n**Status:** sunset\n',
      '.scratch/rest/spec.md': '---\nimported_bucket: "without-feature"\n---\n\n# Ohne Feature\n'
    })
  )
  const epics = [{ id: 'bau', title: 'Bauen', description: '', features: ['suche', 'export'] }]
  parts.boardConfig.save(root, { ...workflowDefaults('de'), epics })
  let now = 0
  const read = vi.spyOn(parts.board, 'read')
  const features = backlogFeatures(parts as never, () => now)
  return { read, list: () => features.read(root), later: (ms: number) => void (now += ms) }
}

it('nennt Epics und Features in der Rangfolge des Boards, auch ein Epic ohne Eintrag', async () => {
  const { epics, features } = await setup().list()
  expect(epics).toEqual([
    { id: 'bau', title: 'Bauen' },
    { id: 'unbekannt', title: 'unbekannt', fixed: true }
  ])
  expect(features.map(({ id, epic, sunset }) => [id, epic, sunset])).toEqual([
    ['suche', 'bau', undefined],
    ['export', 'bau', undefined],
    ['karten', 'unbekannt', undefined],
    ['alt', undefined, true]
  ])
})

it('zählt als offen nur Tickets vor der Prüfspalte und sammelt die Sessions am Feature und an seinen Tickets', async () => {
  const { features } = await setup().list()
  const found = features.find(({ id }) => id === 'export')
  expect(found).toMatchObject({ title: 'Export', tickets: { open: 2, built: 1, human: 0 } })
  expect([...found!.sessions].toSorted()).toEqual([sid('am-feature'), sid('am-ticket')].toSorted())
})

it('liest das Board höchstens einmal je Minute, auch wenn das Handy öfter fragt (313)', async () => {
  const { read, list, later } = setup()
  await Promise.all([list(), list()])
  later(59_000)
  await list()
  expect(read).toHaveBeenCalledOnce()
  later(1_000)
  await list()
  expect(read).toHaveBeenCalledTimes(2)
})

it.each([
  ['ready-for-agent', '', 'open'],
  ['needs-triage', '', 'open'],
  ['claimed', '', 'open'],
  ['ready-for-agent', 'verify', 'built'],
  ['ready-for-human', '', 'human'],
  ['ready-for-human', 'verify', 'built'],
  ['needs-info', '', 'human'],
  ['needs-info', 'verify', 'human'],
  ['resolved', 'verify', undefined]
] as const)('zählt %s mit Stufe „%s“ einmal, als %s (326)', async (status, stage, group) => {
  const parts = boardParts(
    memoryFiles({
      '.scratch/export/spec.md': '---\ndescription: "Schreibt Listen."\n---\n\n# Export\n',
      '.scratch/export/issues/01-a.md': ticket(status, stage && `stage: ${stage}`)
    })
  )
  const { features } = await backlogFeatures(parts as never, () => 0).read(root)
  const none = { open: 0, built: 0, human: 0 }
  expect(features).toMatchObject([{ text: 'Schreibt Listen.', tickets: { ...none, ...(group && { [group]: 1 }) } }])
})
