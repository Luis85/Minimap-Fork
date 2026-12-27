import type { PersonalGit } from '../../ports/personal-git'
import type { PrResult } from '../../../shared/pull-requests'
import { oid, type GitCall } from './publish-status'

type CheckRecord = NonNullable<Parameters<PersonalGit['checkout']>[3]>
const limit = 1024 * 1024
const failure = { reason: 'unavailable' } as const
const ok = { value: true } as const

interface TreeEntry {
  mode: string
  object: string
  name: string
  size: number | undefined
}

const kinds = new Map([
  ['040000', 'tree'],
  ['100644', 'blob'],
  ['100755', 'blob'],
  ['120000', 'blob'],
  ['160000', 'commit']
])

function treeEntry(row: string, hashLength: number): TreeEntry | undefined {
  const match = /^(\d{6}) (tree|blob|commit) ([a-f0-9]+)(?: +([0-9]+|-))?\t/.exec(row)
  if (!match) return
  const [, mode, kind, object, count] = match
  const name = row.slice(match[0].length)
  if (!mode || kinds.get(mode) !== kind || !object || !oid.test(object) || object.length !== hashLength) return
  if (!name || name === '.' || name === '..' || /[/\ufffd]/.test(name)) return
  const size = count && count !== '-' ? Number(count) : undefined
  if (size !== undefined && !Number.isSafeInteger(size)) return
  return { mode, object, name, size }
}

async function treeEntries(
  run: GitCall,
  root: string,
  hash: string,
  lengths = false
): Promise<TreeEntry[] | undefined> {
  const raw = await run(root, ['--no-lazy-fetch', 'ls-tree', lengths ? '-zl' : '-z', '--full-tree', hash])
  const rows = raw?.split('\0')
  if (!rows || rows.pop() !== '') return
  const entries = []
  const names = new Set<string>()
  let bytes = 0
  for (const row of rows) {
    const entry = treeEntry(row, hash.length)
    if (!entry || names.has(entry.name)) return
    names.add(entry.name)
    entries.push(entry)
    // Im Baum liegt „Modus Name\0“, gefolgt von der binären Objekt-ID. Der Baum-Modus hat dort keine führende Null.
    const modeLength = entry.mode === '040000' ? 5 : 6
    bytes += modeLength + 2 + Buffer.byteLength(entry.name) + hash.length / 2
  }
  // Auch eine genau nach einem NUL abgeschnittene Liste darf kein fehlendes Verzeichnis vortäuschen.
  const size = await run(root, ['--no-lazy-fetch', 'cat-file', '-s', hash])
  if (size === bytes + '\n' || size === bytes + '\r\n') return entries
}

async function directoryIn(run: GitCall, root: string, tree: string, name: string) {
  const entries = await treeEntries(run, root, tree)
  if (!entries) return
  const matches = entries.filter((item) => item.name.toLowerCase() === name)
  if (matches.some((item) => item.name !== name)) {
    // Bei core.ignoreCase kann derselbe Pfad im künftigen Checkout auf den anders geschriebenen Baum zeigen.
    const ignoreCase = await run(root, ['config', '--type=bool', '--default=false', '--get', 'core.ignoreCase'])
    if (ignoreCase?.trim() !== 'false') return
  }
  const entry = matches.find((item) => item.name === name)
  if (!entry) return null
  if (entry.mode === '040000') return entry.object
}

export async function checkRecords(
  run: GitCall,
  root: string,
  commit: string,
  checkRecord: CheckRecord
): Promise<PrResult<true>> {
  if (!oid.test(commit)) return failure
  const tree = (await run(root, ['--no-lazy-fetch', 'rev-parse', '--verify', commit + '^{tree}']))?.trim()
  if (!tree || !oid.test(tree) || tree.length !== commit.length) return failure
  const minimap = await directoryIn(run, root, tree, '.minimap')
  if (minimap === null) return ok
  if (!minimap) return failure
  const records = await directoryIn(run, root, minimap, 'pull-requests')
  if (records === null) return ok
  if (!records) return failure
  const entries = await treeEntries(run, root, records, true)
  if (!entries) return failure
  for (const file of entries) {
    if (!file.name.endsWith('.md')) continue
    if ((file.mode !== '100644' && file.mode !== '100755') || file.size === undefined || file.size > limit)
      return failure
    const text = await run(root, ['--no-lazy-fetch', 'cat-file', 'blob', file.object])
    if (text === undefined || Buffer.byteLength(text) !== file.size || /[\0\ufffd]/.test(text)) return failure
    const result = checkRecord(file.name, text)
    if ('reason' in result) return result
  }
  return ok
}
