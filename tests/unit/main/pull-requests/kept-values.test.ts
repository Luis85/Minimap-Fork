/**
 * Wer nur die Stufe ändert, ändert sonst nichts: Jeder andere Wert im Kopf der Akte bleibt, wie er gespeichert ist
 * (native-pull-requests/27 und 29), auch wo das Schema dafür eine Vorgabe kennt. Mit echten Dateien.
 */
import { mkdir, mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { parse } from 'yaml'
import { environmentFiles } from '@src/main/adapters/node-files/text-files'
import { persist, scan } from '@src/main/pull-requests/files'
import { absolutePath } from '@src/shared/brands'
import type { PullRequest } from '@src/shared/pull-requests'
import { fakeGit } from '@tests/fakes/git'

let folder = ''
beforeEach(async () => {
  folder = await realpath(await mkdtemp(join(tmpdir(), 'minimap-pr-werte-')))
})
afterEach(() => rm(folder, { recursive: true, force: true }))

type Fields = Record<string, unknown>
/** Der Kopf samt letztem Umbruch, wie er in der Datei steht. */
const headIn = (text: string) => parse(/^---\n([\s\S]*?\n)---\n/.exec(text)![1]!) as Fields

/** Legt die Akte an, ändert sie wie die App und liefert den Kopf davor und danach. */
async function save(lines: string, change: (item: PullRequest) => Partial<PullRequest>, version = 3) {
  const root = absolutePath(folder)
  const path = join(folder, '.minimap', 'pull-requests', 'csv.md')
  const text = `---\nschema_version: ${version}\nid: csv\ntitle: Test\n${lines}\n---\nText\n`
  await mkdir(join(path, '..'), { recursive: true })
  await writeFile(path, text)
  const { records } = await scan(environmentFiles, root, fakeGit())
  const source = records.get('csv')!
  const result = await persist(environmentFiles, root, { ...source.item, ...change(source.item) }, source)
  expect(result).toHaveProperty('value')
  return { before: headIn(text), after: headIn(await readFile(path, 'utf8')) }
}
const stage = () => ({ stage: 'design' as const })

describe('Werte im Kopf beim Wechsel der Stufe', () => {
  it.each([
    ['mehrere Umbrüche', 'eigen: |+\n  a\n\n\n'],
    ['ein Umbruch', 'eigen: |\n  a'],
    ['nur Umbrüche', 'eigen: "\\n\\n"'],
    ['Leerraum', 'eigen: "a \\t"'],
    ['gefaltet mit Umbrüchen', 'eigen: >+\n  a\n  b\n\n'],
    ['Umbrüche in einem Abschnitt', 'eigen:\n  - tief: |+\n      a\n\n']
  ])('bleibt der letzte Wert Zeichen für Zeichen: %s', async (_, lines) => {
    const { before, after } = await save(lines, stage)
    expect(after['eigen']).toEqual(before['eigen'])
  })
})
