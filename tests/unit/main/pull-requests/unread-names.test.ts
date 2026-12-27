/**
 * Was im Ordner der Akten eine Akte ist, was nur zählt und was nichts ist (native-pull-requests/29 und 31): Eine
 * beschädigte Akte verschwindet auch mit freiem Namen nicht still, eine README erscheint nie als beschädigt.
 */
import { describe, expect, it } from 'vitest'
import { recordsIn, scan } from '@src/main/pull-requests/files'
import { recordMemory } from '@src/main/pull-requests/record-memory'
import { newRecord, writeRecord } from '@src/main/pull-requests/records'
import { absolutePath, type AbsolutePath } from '@src/shared/brands'
import type { EnvironmentFiles } from '@src/main/ports/environment-files'
import { fakeGit } from '@tests/fakes/git'
import { memoryFiles } from '@tests/fakes/memory-files'
import { head, root } from './unsavable.testutil'

const folder = '.minimap/pull-requests'
const draft = { contextId: null as unknown as string, title: 'Export', description: 'Text', branch: 'export' }
const record = (id: string) => writeRecord(newRecord(id, { ...draft, base: 'main', tickets: [] }))
const whole = record('export')

type Verdict = 'Akte' | 'zählt nur' | 'nichts'
/** Wie die App eine einzelne Datei des Ordners einordnet. */
async function verdict(name: string, text: string): Promise<Verdict> {
  const files = memoryFiles({ [`${folder}/${name}`]: text })
  const { records, unread, invalid } = await scan(files, root, fakeGit())
  const shown = records.size + unread.size
  // Was die Liste nicht vollständig nennt, weiß auch, wer nur die Datensätze eines Ordners liest.
  expect((await recordsIn(recordMemory(files), root)).unread).toBe(invalid > 0)
  expect(invalid).toBe(records.size ? 0 : invalid && 1)
  return shown ? 'Akte' : invalid ? 'zählt nur' : 'nichts'
}

const table: [name: string, what: string, text: string, expected: Verdict][] = [
  // Der Name der App und der Skills reicht.
  ['pr-csv.md', 'leer', '', 'Akte'],
  ['12-csv.md', 'nur Text', '# Notiz\n', 'Akte'],
  // Mit freiem Namen: Fassung oder eigene ID im Kopf, auch in einem ohne Ende oder mit Fehlern.
  ['export.md', 'unversehrt', whole, 'Akte'],
  ['export.md', 'Kopf ohne Ende mit Fassung', '---\nschema_version: 3\ntitle: X\n', 'Akte'],
  ['export.md', 'Kopf ohne Ende mit eigener ID', '---\nid: export\ntitle: X\n', 'Akte'],
  ['export.md', 'eigene ID in Anführungszeichen', '---\ntitle: X\nid: "export" # so\n', 'Akte'],
  ['export.md', 'Kopf ohne Ende vor dem Text', '---\nid: export\ntitle: X\n\n# X\n\nText\n', 'Akte'],
  ['export.md', 'Kommentar im Kopf ohne Ende', '---\n# von Hand\nid: export\n', 'Akte'],
  ['export.md', 'mit CRLF', '---\r\nid: export\r\ntitle: X\r\n', 'Akte'],
  ['export.md', 'Konfliktmarken davor', '<<<<<<< HEAD\n---\nid: export\n---\n', 'Akte'],
  ['export.md', 'Fehler im Kopf mit eigener ID', '---\n"offen\nid: export\n---\n', 'Akte'],
  ['export.md', 'abgelehnter Kopf mit eigener ID', '---\nid: export\na: &a 1\nb: *a\n---\n', 'Akte'],
  ['2024.md', 'eigene ID als Zahl', '---\nid: 2024\n---\n', 'Akte'],
  ['undefined.md', 'keine ID im Kopf', '---\nname: x\n---\n', 'nichts'],
  // Was eine Akte gewesen sein kann, ohne dass es dasteht.
  ['export.md', 'leer', '', 'zählt nur'],
  ['export.md', 'nur Leerraum', '\n \n', 'zählt nur'],
  ['export.md', 'nach zwei Zeichen abgeschnitten', '--', 'zählt nur'],
  ['export.md', 'nach dem Anfang abgeschnitten', '---\n', 'zählt nur'],
  ['export.md', 'im ersten Schlüssel abgeschnitten', '---\nschema_ver', 'zählt nur'],
  ['export.md', 'in der ID abgeschnitten', '---\nid: exp', 'zählt nur'],
  ['export.md', 'BOM und Leerzeile davor', '\uFEFF\n---\ntitle: X\n', 'zählt nur'],
  ['export.md', 'Leerzeichen nach dem Anfang', '--- \ntitle: X\n', 'zählt nur'],
  ['export.md', 'Fehler im Kopf ohne ID', '---\ntitle: a: b\n---\nText\n', 'zählt nur'],
  ['export.md', 'abgelehnter Kopf ohne ID', '---\na: &a 1\nb: *a\n---\n', 'zählt nur'],
  ['export.md', 'fremde ID ohne Fassung', '---\nid: pr-csv\ntitle: X\n---\n', 'zählt nur'],
  ['export.md', 'Felder einer Akte ohne ID und Fassung', '---\ntitle: X\nbranch: x\n---\n', 'zählt nur'],
  // Erkennbar etwas anderes.
  ['README.md', 'leer', '', 'nichts'],
  ['readme.en.md', 'mit offenem Kopf', '---\ntitle: Akten\n', 'nichts'],
  ['README.md', 'nennt die Fassung im Text', 'So:\n\nschema_version: 3\n', 'nichts'],
  ['notiz.md', 'Text mit Überschrift', '# Notiz\n\nid: notiz\n', 'nichts'],
  ['notiz.md', 'Text ohne Überschrift', 'Morgen aufräumen\n', 'nichts'],
  ['notiz.md', 'Text mit einer Linie davor', '---\n\nMorgen aufräumen\n', 'nichts'],
  ['notiz.md', 'Beispiel im Codeblock', 'So:\n\n```yaml\nid: notiz\n```\n', 'nichts'],
  ['vorlage.md', 'eigener Kopf', '---\nname: Vorlage\n---\nText\n', 'nichts']
]

describe('Dateien im Ordner der Akten', () => {
  it.each(table)('%s, %s', async (name, _what, text, expected) => {
    expect(await verdict(name, text)).toBe(expected)
  })

  it('keine Akte verschwindet still, wo immer sie abbricht', async () => {
    for (let end = 0; end < whole.length; end++) {
      const cut = whole.slice(0, end)
      expect(await verdict('export.md', cut), JSON.stringify(cut)).not.toBe('nichts')
      expect(await verdict('README.md', cut.slice(0, 20)), JSON.stringify(cut)).toBe('nichts')
    }
  })

  it('zeigt eine README auch dann nicht, wenn sie sich nicht öffnen lässt', async () => {
    const files = {
      ...memoryFiles({ [`${folder}/README.md`]: 'x' }),
      readText: async () => ({ reason: 'failed' as const })
    }
    const { unread, invalid } = await scan(files, root, fakeGit())
    expect([unread.size, invalid]).toEqual([0, 0])
  })
})

describe('mehrere Arbeitskopien', () => {
  const second = absolutePath('/zwei')
  /** Liest den geöffneten Ordner und eine zweite Arbeitskopie, je mit diesem Text in `export.md`. */
  async function both(opened: string, other: string) {
    const texts = new Map<AbsolutePath, EnvironmentFiles>(
      [[root, opened] as const, [second, other] as const].map(([at, text]) => [
        at,
        memoryFiles({ [`${folder}/export.md`]: text })
      ])
    )
    const git = fakeGit()
    git.workflow.listWorktrees = async () => ({
      value: [root, second].map((at, i) => `worktree ${at}\nHEAD ${head}\nbranch refs/heads/b${i}\n\n`).join('')
    })
    git.nativeFolders.list = async () => ({ value: [root, second].map((path) => ({ path, key: path, busy: false })) })
    const files = {
      ...memoryFiles({}),
      list: (...[at, ...rest]: Parameters<EnvironmentFiles['list']>) => texts.get(at)!.list(at, ...rest),
      readText: (...[at, ...rest]: Parameters<EnvironmentFiles['readText']>) => texts.get(at)!.readText(at, ...rest)
    }
    return scan(files, root, git)
  }

  it('eine leere Kopie im geöffneten Ordner sperrt die lesbare, denn dann war sie eine Akte', async () => {
    const { records, unread, conflicts, invalid } = await both('', whole)
    expect([records.size, unread.size, [...conflicts], invalid]).toEqual([1, 0, ['export'], 1])
    expect(records.get('export')?.item.damage).toMatchObject({ kind: 'no-head' })
    // Woanders sperrt sie nicht: Es gilt die im geöffneten Ordner (M2-86).
    const healthy = await both(whole, '')
    expect([healthy.records.size, healthy.unsure.size, healthy.conflicts.size, healthy.invalid]).toEqual([1, 0, 0, 0])
    expect(healthy.records.get('export')?.item).not.toHaveProperty('damage')
  })

  it('zählt eine Datei einmal, auch wenn sie in beiden Kopien leer oder in einer als Akte erkennbar ist', async () => {
    expect(await both('', '')).toMatchObject({ unread: new Map(), invalid: 1 })
    const { unread, invalid } = await both('', '---\nid: export\n')
    expect([unread.get('export')?.root, invalid]).toEqual([second, 1])
  })
})
