import { spawnSync } from 'node:child_process'
import { mkdtempSync, unlinkSync, rmdirSync, existsSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { fileURLToPath } from 'node:url'
import { createHash } from 'node:crypto'

// Deterministische Projektion aus dem bereits gelesenen und validierten Markdown.
// Jede Unterhaltung enthält 100 Nachrichten. Session-Transkripte fehlen absichtlich.
function project(i) {
  const thread = Math.floor(i / 100)
  const sender = ['tester', 'reviewer', 'builder', 'architect', 'writer'][i % 5]
  const receiver = i % 3 ? 'human:owner' : 'agent:qa'
  const state = ['done', 'queued', 'uncertain'][i % 3]
  const kind = ['question', 'decision', 'handoff', 'assignment'][i % 4]
  const path = i % 7 === 0 ? 'src/inbox/fehlerbericht-' + thread + '.md' : ''
  const body =
    'Änderungen an der Inbox für den nächsten Durchlauf prüfen. ' +
    (i % 17 ? 'Der Auftrag behält seine ursprüngliche Kennung.' : 'Wiederanlauf nach Abbruch überprüfen.')
  return [
    'Unterhaltung ' + thread,
    'from:' + sender,
    'to:' + receiver,
    'status:' + state,
    'type:' + kind,
    'ticket:inbox/' + thread,
    thread % 10 === 0 ? 'is:archived' : 'is:open',
    path,
    body,
    'Vorgang ' + i
  ]
    .join('\n')
    .normalize('NFC')
    .toLowerCase()
}

const queries = [
  'wiederanlauf',
  'prüfen',
  'from:reviewer',
  'ticket:inbox/32',
  'fehlerbericht-21.md',
  'type:decision',
  'is:archived',
  'status:uncertain',
  'id',
  'vorgang 9999'
]

function memoryIndex(texts) {
  const rows = new Map(texts.map((text, i) => [i + 1, text]))
  return {
    find: (term) => {
      const result = []
      for (const [id, text] of rows) if (text.includes(term)) result.push(id)
      return result
    },
    bytes: 0,
    close() {
      rows.clear()
    }
  }
}

function diskIndex(texts, path) {
  const db = new DatabaseSync(path)
  db.exec("CREATE VIRTUAL TABLE docs USING fts5(body, tokenize='trigram'); BEGIN")
  const add = db.prepare('INSERT INTO docs(body) VALUES (?)')
  for (const text of texts) add.run(text)
  db.exec('COMMIT')
  const match = db.prepare('SELECT rowid FROM docs WHERE docs MATCH ? ORDER BY rowid')
  const scan = db.prepare('SELECT rowid FROM docs WHERE instr(body, ?) > 0 ORDER BY rowid')
  return {
    find: (term) =>
      (term.length < 3 ? scan.all(term) : match.all('"' + term.replaceAll('"', '""') + '"')).map((row) => row.rowid),
    bytes: statSync(path).size,
    close() {
      db.close()
    }
  }
}

function elapsed(start) {
  return Math.round((performance.now() - start) * 1000) / 1000
}

function one(strategy, path) {
  global.gc()
  const before = process.memoryUsage().rss
  const start = performance.now()
  const texts = Array.from({ length: 10000 }, (_, i) => project(i))
  const index = strategy === 'map' ? memoryIndex(texts) : diskIndex(texts, path)
  const buildMs = elapsed(start)
  texts.length = 0
  global.gc()
  const rss = process.memoryUsage().rss
  const hash = createHash('sha256')
  const times = []
  for (let i = 0; i < queries.length * 3; i++) {
    const term = queries[i % queries.length]
    const begin = performance.now()
    const ids = index.find(term)
    times.push(elapsed(begin))
    hash.update(JSON.stringify(ids))
  }
  const bytes = index.bytes
  index.close()
  return { buildMs, before, rss, bytes, times, hash: hash.digest('hex') }
}

if (process.argv[2]) {
  const dir = mkdtempSync(join(tmpdir(), 'minimap-25-'))
  try {
    const first = one(process.argv[2], join(dir, 'first.sqlite'))
    const rebuild = one(process.argv[2], join(dir, 'rebuild.sqlite'))
    console.log(JSON.stringify({ first, rebuild }))
  } finally {
    for (const name of ['first.sqlite', 'rebuild.sqlite']) {
      const file = join(dir, name)
      if (existsSync(file)) unlinkSync(file)
    }
    rmdirSync(dir)
  }
} else {
  let expected
  for (let i = 0; i < 20; i++) {
    for (const strategy of i % 2 ? ['fts', 'map'] : ['map', 'fts']) {
      const child = spawnSync(
        process.execPath,
        ['--no-warnings', '--expose-gc', fileURLToPath(import.meta.url), strategy],
        { encoding: 'utf8', windowsHide: true }
      )
      if (child.status !== 0) {
        console.error(child.stderr)
        process.exit(1)
      }
      const result = JSON.parse(child.stdout)
      expected ??= result.first.hash
      if (result.first.hash !== expected || result.rebuild.hash !== expected) {
        console.error('Trefferlisten weichen ab', i, strategy)
        process.exit(1)
      }
      console.log(JSON.stringify({ trial: i + 1, strategy, ...result }))
    }
  }
}
