/** E306 am echten Skript: Beispiele gehören der Akte, auch wenn sie eine echte Spiegelmarke enthalten. */
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { parseRecordFile } from '@scripts/lib/pr-record.mjs'
import { bodyOf, countOf } from '../shared/record-headings.testutil'

const url = 'https://github.com/o/r/pull/7'
const link = url + '#issuecomment-123'
const mirror = '## Kommentare auf GitHub'
const example = '- 2026-12-22 · kim · Beispiel ([Link](' + link + '))'
const head =
  '---\nschema_version: 3\nid: hier\ntitle: Titel\nstage: design\nbranch: x\nbase: main\n' +
  'github: {number: 7, url: "' +
  url +
  '", state: open, node_id: n, labels: [], assignees: []}\n---\n\n'
const intro = 'Vorwort\n\n```sh\n# Beispiel\n```\n\nEigen\n=====\n\n'

function record(dir: string) {
  const folder = join(dir, '.minimap', 'pull-requests')
  mkdirSync(folder, { recursive: true })
  const file = join(folder, 'hier.md')
  const write = (local: string) => writeFileSync(file, head + intro + 'Text\n\n' + local + '\n')
  const sync = (lines: string[]) => {
    const comments = lines.map((body) => ({ body, author: { login: 'kim' }, createdAt: '2026-12-22', url: link }))
    const pr = {
      number: 7,
      url,
      title: 'Neu',
      headRefName: 'x',
      baseRefName: 'main',
      state: 'OPEN',
      body: 'Neu',
      comments
    }
    execFileSync(process.execPath, ['.claude/skills/claim-pr/pr-record.mjs', '--dir', dir, '--sync'], {
      input: JSON.stringify(pr)
    })
    const text = readFileSync(file, 'utf8')
    expect(parseRecordFile(text)?.description).toBe('Neu')
    return bodyOf(text)
  }
  return { write, sync }
}

it.each([mirror, 'Kommentare auf GitHub\n-------------------', '## **Kommentare\u00a0auf GitHub**'])(
  'erneuert nur echte Kommentare unter „%s“ außerhalb von Beispielen',
  (heading) => {
    const dir = mkdtempSync(join(tmpdir(), 'minimap-markdown-'))
    try {
      const { write, sync } = record(dir)
      write(mirror)
      const list = sync(['Beispiel']).split(mirror)[1]!.trim()
      expect(list).toContain(example)
      const local = [
        '## Kommentare',
        '',
        '~~~md',
        mirror,
        '~~~',
        '',
        heading,
        '',
        'Beispiel:',
        '',
        '```md',
        list,
        '## Ein Beispiel',
        example,
        '```',
        '',
        'Privat'
      ].join('\n')
      write(local)
      for (const lines of [['Aktuell'], []]) {
        const once = sync(lines)
        expect(once).toContain(intro)
        expect(once).toContain(local)
        expect(countOf(once, ' · Aktuell')).toBe(lines.length)
        if (lines.length) expect(once.indexOf(' · Aktuell')).toBeGreaterThan(once.indexOf('Privat'))
        expect(sync(lines)).toBe(once)
      }
    } finally {
      rmSync(dir, { recursive: true, force: true, maxRetries: 5 })
    }
  },
  60_000
)
