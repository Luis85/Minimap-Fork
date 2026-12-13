import { strict as assert } from 'node:assert'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdtemp, mkdir, writeFile, readFile, stat, utimes, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import * as v from 'valibot'

const timestamp = new Date('2026-01-01T10:00:00Z')
const metadata = v.strictObject({
  id: v.string(),
  from: v.string(),
  created_at: v.string()
})
const subjects = ['local', 'mcp', 'import']

async function publish(root, id) {
  const header = { id, from: 'agent:builder', created_at: timestamp.toISOString() }
  await writeFile(join(root, 'inbox', id + '.md'), ['---', JSON.stringify(header), '---', 'Auftrag'].join('\n'), {
    flag: 'wx'
  })
}

async function observe(root, id, git) {
  const relative = 'inbox/' + id + '.md'
  const file = join(root, relative)
  await utimes(file, timestamp, timestamp)
  const bytes = await readFile(file)
  const parsed = v.safeParse(v.pipe(v.string(), v.parseJson(), metadata), bytes.toString('utf8').split('\n')[1])
  assert(parsed.success)
  assert.equal(parsed.output.id, id)
  return {
    ...parsed.output,
    mtime: (await stat(file)).mtimeMs,
    hash: createHash('sha256').update(bytes).digest('hex'),
    tracked: git('ls-files', '--cached', '--', relative) === relative
  }
}

// Entscheidungsmodell vor der eigentlichen Freigabe und Zustellreservierung.
// Ein Kandidat ist noch keine Ausführung.
function classify(checkpoint, current, file, policy = 'approval') {
  if (!checkpoint || checkpoint.root !== current.root || checkpoint.branch !== current.branch) return 'history'
  const prior = checkpoint.seen.get(file.id)
  if (prior) return prior === file.hash ? 'known' : 'conflict'
  const receipt = checkpoint.pending.get(file.id)
  if (receipt) {
    if (receipt.hash !== file.hash || receipt.from !== file.from) return 'conflict'
    if (receipt.root !== current.root || receipt.branch !== current.branch) return 'confirm'
    return 'verified'
  }
  if (file.tracked) return 'history'
  if (policy === 'verified') return 'read_only'
  if (checkpoint.head !== current.head || policy !== 'trusted') return 'confirm'
  return 'local_candidate'
}

test('Gleiche Zeiten unterscheiden weder lokale Datei, belegte Publikation noch Branchimport', async () => {
  const root = await mkdtemp(join(tmpdir(), 'inbox24-'))
  try {
    const git = (...args) =>
      execFileSync('git', ['-c', 'user.name=Probe', '-c', 'user.email=probe@example.invalid', ...args], {
        cwd: root,
        windowsHide: true,
        encoding: 'utf8',
        env: {
          PATH: process.env.PATH,
          SystemRoot: process.env.SystemRoot,
          GIT_CONFIG_GLOBAL: join(root, 'empty.config'),
          GIT_CONFIG_NOSYSTEM: '1'
        }
      }).trim()
    git('init', '--quiet', '--initial-branch=main', '--template=')
    git('commit', '--quiet', '--allow-empty', '-m', 'Basis')
    const state = () => ({
      root: git('rev-parse', '--show-toplevel'),
      branch: git('symbolic-ref', 'HEAD'),
      head: git('rev-parse', 'HEAD')
    })
    const checkpoint = { ...state(), seen: new Map(), pending: new Map() }
    git('switch', '--quiet', '-c', 'import')
    await mkdir(join(root, 'inbox'))
    await publish(root, 'import')
    git('add', '--', 'inbox/import.md')
    git('commit', '--quiet', '-m', 'Historie')
    git('switch', '--quiet', 'main')
    await mkdir(join(root, 'inbox'), { recursive: true })
    await publish(root, 'local')
    await publish(root, 'mcp')
    const local = await observe(root, 'local', git)
    const verified = await observe(root, 'mcp', git)
    const current = state()
    // Nur der lokale Koordinator legt einen Beleg an. In der Datei gibt es kein Herkunftsrecht.
    const receipt = { ...current, hash: verified.hash, from: verified.from }
    checkpoint.pending.set(verified.id, receipt)
    assert.equal(classify(checkpoint, current, local), 'confirm')
    assert.equal(classify(checkpoint, current, local, 'verified'), 'read_only')
    assert.equal(classify(checkpoint, current, local, 'trusted'), 'local_candidate')
    assert.equal(classify(checkpoint, current, verified), 'verified')
    assert.equal(classify(checkpoint, current, { ...verified, hash: 'unbekannt' }), 'conflict')
    assert.equal(classify(checkpoint, current, { ...verified, from: 'agent:other' }), 'conflict')
    checkpoint.pending.set(verified.id, { ...receipt, root: 'other' })
    assert.equal(classify(checkpoint, current, verified), 'confirm')
    checkpoint.pending.set(verified.id, receipt)

    git('switch', '--quiet', 'import')
    const branch = state()
    const files = await Promise.all(subjects.map((id) => observe(root, id, git)))
    assert.deepEqual(
      files.map((f) => f.tracked),
      [false, false, true]
    )
    assert.deepEqual(
      files.map((f) => f.mtime),
      subjects.map(() => timestamp.getTime())
    )
    assert.deepEqual(
      files.map((f) => f.created_at),
      subjects.map(() => timestamp.toISOString())
    )
    for (const file of files) {
      assert.equal(classify(checkpoint, branch, file, 'trusted'), 'history')
      assert.equal(classify(null, branch, file, 'trusted'), 'history')
    }
    // Ein Merge in denselben Branch ist ebenfalls kein Beleg für neue lokale Arbeit.
    git('switch', '--quiet', 'main')
    git('merge', '--quiet', '--ff-only', 'import')
    const merged = state()
    assert.equal(merged.branch, checkpoint.branch)
    assert.notEqual(merged.head, checkpoint.head)
    assert.equal(classify(checkpoint, merged, files[2], 'trusted'), 'history')
    assert.equal(classify(checkpoint, merged, local, 'trusted'), 'confirm')
    assert.equal(classify(checkpoint, merged, verified), 'verified')
    assert.equal(classify(null, merged, verified), 'history')
    checkpoint.seen.set(verified.id, verified.hash)
    assert.equal(classify(checkpoint, merged, verified), 'known')
    assert.equal(classify(checkpoint, merged, { ...verified, hash: 'abweichend' }), 'conflict')
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})
