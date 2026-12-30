/** Zu welchen Features ein Pull Request nach seinem Datensatz gehört (workflows/88). */
import { expect, it, vi } from 'vitest'
import { createRecordFeatures } from '@src/main/pull-requests/record-features'
import { absolutePath } from '@src/shared/brands'
import { fakeGit } from '@tests/fakes/git'
import { memoryFiles } from '@tests/fakes/memory-files'
import { pull, repository } from '@tests/fakes/watched-pulls'

const root = absolutePath('/projekt')
const tree = absolutePath('/projekt-2')

interface RecordText {
  branch: string
  tickets: string[]
  features?: string[]
  github?: number | undefined
  url?: string
}
const record = (id: string, { branch, tickets, features, github, url = repository }: RecordText) =>
  [
    '---',
    'schema_version: 3',
    'id: ' + id,
    'title: Demo',
    'branch: ' + branch,
    'base: main',
    ...(features ? [`features: ${JSON.stringify(features)}`] : []),
    ...(github
      ? [
          'github:',
          '  number: ' + String(github),
          `  url: https://github.com/${url}/pull/${String(github)}`,
          '  state: open'
        ]
      : []),
    '---',
    '# Demo',
    '',
    '## Tickets',
    '',
    ...tickets.map((ticket) => `- \`.scratch/${ticket}.md\``),
    ''
  ].join('\n')
const pathOf = (id: string) => `.minimap/pull-requests/${id}.md`

/** `texts`: im geöffneten Ordner, `own`: im Worktree. */
function setUp(
  texts: Record<string, string>,
  own: Record<string, string> = {},
  backlogOf: () => Promise<string> = async () => '.scratch'
) {
  const [main, other] = [memoryFiles(texts), memoryFiles(own)]
  const at = (folder: string) => (folder === tree ? other : main)
  const files: Pick<typeof main, 'list' | 'readText'> = {
    list: (folder, ...rest) => at(folder).list(folder, ...rest),
    readText: (folder, ...rest) => at(folder).readText(folder, ...rest)
  }
  const git = fakeGit()
  const world = { trees: [`worktree ${root}\nHEAD ${'a'.repeat(40)}\nbranch refs/heads/main\n`] }
  git.nativeFolders.list = async () => ({ value: [root, tree].map((path) => ({ key: path, path, busy: false })) })
  git.workflow.listWorktrees = async () => ({ value: world.trees.join('\n') })
  const features = createRecordFeatures({ files, git, backlogOf })
  const read = (...pulls: ReturnType<typeof pull>[]) => features.refresh(root, { repository, pulls })
  return { files, world, read, of: (number: number) => features.of(root, number) }
}

it('nennt je Feature den Ordner einmal, über die Nummer oder ohne GitHub über den Branch', async () => {
  const { read, of } = setUp({
    [pathOf('pr-a')]: record('pr-a', {
      branch: 'alt',
      github: 2,
      tickets: ['eilig/issues/01-a', 'eilig/issues/02-b', 'ruhig/issues/01-a']
    }),
    [pathOf('pr-b')]: record('pr-b', { branch: 'feature/3', tickets: ['anderes/issues/01-a'] }),
    [pathOf('pr-c')]: record('pr-c', { branch: 'x', github: 4, url: 'org/fremd', tickets: ['fremd/issues/01-a'] })
  })
  await read(pull(2), pull(3), pull(4))
  expect(of(2)).toEqual(['.scratch/eilig', '.scratch/ruhig'])
  expect(of(3)).toEqual(['.scratch/anderes'])
  expect(of(4)).toEqual([])
})

it('folgt der Angabe im Datensatz statt den Tickets, auch wenn sie leer ist (remote-control/324)', async () => {
  const tickets = ['eilig/issues/01-a']
  const { read, of } = setUp({
    [pathOf('pr-a')]: record('pr-a', { branch: 'feature/2', github: 2, tickets, features: ['kosten'] }),
    [pathOf('pr-b')]: record('pr-b', { branch: 'feature/3', github: 3, tickets, features: [] })
  })
  await read(pull(2), pull(3))
  expect(of(2)).toEqual(['.scratch/kosten'])
  expect(of(3)).toEqual([])
})

it('nimmt den Datensatz aus dem Worktree des Branches vor dem im geöffneten Ordner', async () => {
  const { world, read, of } = setUp(
    { [pathOf('pr-a')]: record('pr-a', { branch: 'feature/2', github: 2, tickets: ['alt/issues/01-a'] }) },
    {
      [pathOf('pr-a')]: record('pr-a', { branch: 'feature/2', github: 2, tickets: ['neu/issues/01-a'] }),
      [pathOf('pr-b')]: record('pr-b', { branch: 'feature/3', github: 3, tickets: ['fremd/issues/01-a'] })
    }
  )
  world.trees.push(`worktree ${tree}\nHEAD ${'a'.repeat(40)}\nbranch refs/heads/feature/2\n`)
  await read(pull(2), pull(3))
  expect(of(2)).toEqual(['.scratch/neu'])
  expect(of(3)).toEqual([])
})

it('behält das zuletzt Gelesene, solange sich ein Datensatz nicht lesen lässt', async () => {
  const text = record('pr-a', { branch: 'feature/2', github: 2, tickets: ['eilig/issues/01-a'] })
  const { files, read, of } = setUp({ [pathOf('pr-a')]: text })
  await read(pull(2))
  const readText = files.readText
  files.readText = async () => ({ reason: 'failed' })
  await read(pull(2))
  expect(of(2)).toEqual(['.scratch/eilig'])
  files.readText = readText
  await read(pull(3))
  expect(of(2)).toEqual([])
})

it('kennt die Features aus Tickets auch ohne lesbare Konfiguration des Backlogs (remote-control/324)', async () => {
  const tickets = record('pr-a', { branch: 'a', github: 2, tickets: ['eilig/issues/01-a'] })
  const named = record('pr-b', { branch: 'b', github: 3, tickets: [], features: ['ruhig'] })
  const backlogOf = vi.fn(async () => '.scratch')
  const { read, of } = setUp({ [pathOf('pr-a')]: tickets, [pathOf('pr-b')]: named }, {}, backlogOf)
  backlogOf.mockRejectedValueOnce(Error('nicht lesbar'))
  await read(pull(2), pull(3))
  expect(of(2)).toEqual(['.scratch/eilig'])
  expect(of(3)).toEqual([])
  await read(pull(2), pull(3))
  expect(of(3)).toEqual(['.scratch/ruhig'])
  backlogOf.mockRejectedValueOnce(Error('nicht lesbar'))
  await read(pull(2), pull(3))
  expect(of(3)).toEqual(['.scratch/ruhig'])
})
