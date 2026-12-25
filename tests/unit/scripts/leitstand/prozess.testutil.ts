/** Gemeinsames der Tests zum Prozess: erfundene Schnappschüsse im Speicher, gelesen wie die aus Git. */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { readDepartment } from '@scripts/leitstand/dateien.ts'
import { type Process, processOf } from '@scripts/leitstand/prozess.ts'
import { courseOf, type HistoryReader, type Snapshot } from '@scripts/leitstand/verlauf.ts'
import { runOf } from './leitstand.testutil.ts'

const LEAD = { ref: 'beispiel/leitung', file: 'factory/lauf.json' }
export const BUILD = { branch: 'beispiel/bau', file: 'factory/bau.json' }
const LEAD_KEY = `${LEAD.ref}:${LEAD.file}`
export const BUILD_KEY = `${BUILD.branch}:${BUILD.file}`

/** Eine Laufdatei nach einem Commit; ein Text steht für eine, die kein JSON ist, `null` für eine gelöschte. */
export interface Shot {
  at: string
  content: object | string | null
  rewritten?: boolean
}
type Files = Readonly<Record<string, readonly Shot[]>>

const textOf = (content: Shot['content']): string | undefined =>
  typeof content === 'string' ? content : content ? JSON.stringify(content) : undefined
const snapshot = ({ at, content, rewritten = false }: Shot): Snapshot => ({
  at: Date.parse(at),
  rewritten,
  text: textOf(content)
})

export const readerOf = (files: Files, shallow = false): HistoryReader => ({
  isShallow: () => shallow,
  read: (places) => places.map(({ ref, file }) => files[`${ref}:${file}`]?.map(snapshot))
})

export interface Scene {
  now: string
  lead: readonly Shot[]
  files?: Files
  shallow?: boolean
  /** Der Stand, den die Seite zeigt; ohne ihn der letzte Schnappschuss. */
  current?: object
}

export const courseIn = ({ now, lead, files = {}, shallow }: Scene) =>
  courseOf(LEAD, readerOf({ [LEAD_KEY]: lead, ...files }, shallow), Date.parse(now))

/** Der Prozess aus Schnappschüssen, mit dem jeweils letzten als jetzigem Stand. */
export function processIn(scene: Scene): Process {
  const { now, lead, files = {}, current } = scene
  const run = runOf(current ?? (lead.at(-1)?.content as object))
  const read = (branch: string, file: string) => textOf(files[`${branch}:${file}`]?.at(-1)?.content ?? null)
  const departments = run.departments.map((entry) => readDepartment(entry, read))
  return processOf(courseIn(scene), run, departments, Date.parse(now))
}

export const example = (): Scene =>
  JSON.parse(readFileSync(resolve(import.meta.dirname, '../../../../fixtures/leitstand/prozess.json'), 'utf8'))

/** `7` heißt 07:00 am 5. Januar, `7.5` halb acht, `25` ein Uhr am Tag danach. */
export const at = (hour: number): string => new Date(Date.UTC(2026, 0, 5) + hour * 3_600_000).toISOString()

/** `lauf.json` um diese Zeit; `packages` nennt je Paket nur, was zählt. */
export const shot = (hour: number, part: object): Shot => ({ at: at(hour), content: { title: 'Kasse', ...part } })

const COMMIT = 'abcdef0'
/** Der wievielte Commit eines Pakets. */
export const commit = (n: number): string => `${COMMIT}${n}`
export const building = (id: string) => ({ id, started: true })
export const delivered = (id: string, n = 1) => ({ id, commit: commit(n) })
export const reviewed = (id: string, n = 1, verdict: 'frei' | 'hält' = 'frei', of = n) => ({
  ...delivered(id, n),
  review: { verdict, commit: commit(of) }
})
export const released = (id: string, n = 1) => ({
  ...reviewed(id, n),
  release: { commit: commit(n), product: 'frei', ux: 'frei', architecture: 'frei' }
})
