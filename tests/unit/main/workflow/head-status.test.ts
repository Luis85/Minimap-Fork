import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { parse } from 'yaml'
import { setFeatureSunset } from '@src/main/workflow/write-sunset'
import { updateTicket } from '@src/main/workflow/write-ticket'
import { entryPath, sessionIdFrom } from '@src/shared/brands'
import { splitHead } from '@src/shared/frontmatter'
import type { Change } from '@src/shared/workflow/apply-change'
import { legacyField } from '@src/shared/workflow/markdown'
import { environment, put, ticketAt, useWorkflowEnvironment, write } from './workflow.testutil'

useWorkflowEnvironment()

/**
 * Steht der Status im Kopf und als Zeile `**Status:**` im Text, nennen beide nach einer Änderung denselben
 * (workflow-board/92). Früher schrieb Minimap ihn bei einem Kopf, den es nicht las, in den Text.
 */

const TICKET = '.scratch/a/issues/01-eins.md'
const SPEC = '.scratch/a/spec.md'
const BODY = '# 01: Eins\n\n**Status:** ready-for-human\n\n- [x] a\n'
const text = (path: string): Promise<string> => readFile(join(environment, path), 'utf8')
const withHead = (head: string, body = BODY): string => `---\n${head}\n---\n${body}`

/** Der Status im Kopf, den ein YAML-Leser sieht, und der im Text; ohne die Zeile `undefined`. */
async function statuses(path: string): Promise<{ head: string; line: string | undefined }> {
  const { yaml, body } = splitHead(await text(path))!
  const { status } = parse(`${yaml}\n`) as { status: string }
  return { head: status.trim(), line: legacyField(body, 'Status') }
}

async function change(what: Change): Promise<void> {
  const result = await updateTicket(write(), entryPath(TICKET), (await ticketAt(TICKET)).hash, what)
  expect(result.kind).toBe('saved')
}

const forms: [string, (status: string) => string][] = [
  ['eingerückt', (status) => `  status: ${status}\n  eigen: 1`],
  ['Name in Anführungszeichen', (status) => `"status": ${status}`],
  ['ein anderer Name in Anführungszeichen', (status) => `status: ${status}\n"eigen": 1`],
  ['Status als Blocktext', (status) => `status: >-\n  ${status}`],
  ['Status in der Zeile darunter', (status) => `status:\n  ${status}\neigen: 1`],
  ['Schlüssel hinter ?', (status) => `? status\n: ${status}`],
  ['Kommentar dahinter', (status) => `status: ${status} # K`],
  ['Blocktext in einem anderen Feld', (status) => `description: |\n  Text\nstatus: ${status}`],
  ['Klammern', (status) => `{ status: ${status}, eigen: 1 }`],
  ['Klammern über mehrere Zeilen', (status) => `{\n  status: ${status}\n}`]
]

describe.each(forms)('Kopf und Text nennen denselben Status: %s', (_name, form) => {
  it('über schließen, öffnen, archivieren, zurückholen, ändern und annehmen hinweg', async () => {
    const accept = { kind: 'review', action: { kind: 'accept' }, date: '2026-12-26', notes: [] } satisfies Change
    const steps: [Change, string][] = [
      [{ kind: 'resolve' }, 'resolved'],
      [{ kind: 'reopen' }, 'ready-for-agent'],
      [{ kind: 'archive' }, 'archived'],
      [{ kind: 'restore' }, 'ready-for-agent'],
      [{ kind: 'status', status: 'needs-info' }, 'needs-info'],
      [{ kind: 'status', status: 'ready-for-agent' }, 'ready-for-agent'],
      [{ kind: 'stage', stage: 'verify' }, 'ready-for-agent'],
      [accept, 'resolved']
    ]
    await put(TICKET, withHead(form('ready-for-agent')))
    for (const [step, status] of steps) {
      await change(step)
      const { head, line } = await statuses(TICKET)
      expect(head).toBe(status)
      expect(line ?? status).toBe(status)
    }
  })

  it('beim Einstellen und Wiederbeleben, am Ticket und am Feature', async () => {
    await put(TICKET, withHead(form('ready-for-agent')))
    await put(SPEC, withHead(form('active'), '# A\n\n**Status:** sunset\n\nText\n'))
    for (const [input, feature, ticket] of [
      [{ reason: 'Zu teuer' }, 'sunset', 'wontfix'],
      [{ restoreTickets: true }, 'active', 'ready-for-agent'],
      [{ reason: '' }, 'sunset', 'wontfix']
    ] as const) {
      expect((await setFeatureSunset(write(), { feature: 'a', ...input })).kind).toBe('saved')
      for (const [path, status] of [
        [SPEC, feature],
        [TICKET, ticket]
      ] as const) {
        const { head, line } = await statuses(path)
        expect(head).toBe(status)
        expect(line ?? status).toBe(status)
      }
    }
  })
})

it('zieht die Zeile im Text nach, solange der Kopf nicht in Minimaps eigener Form steht', async () => {
  await put(TICKET, withHead('  status: ready-for-agent\n  eigen: 1'))
  await change({ kind: 'archive' })
  expect(await text(TICKET)).toBe(
    withHead(
      '  status: archived\n  eigen: 1\n  archived_from: ready-for-agent',
      BODY.replace('ready-for-human', 'archived')
    )
  )
})

it('lässt den Kopf an seiner Form erkennbar, damit die nächste Änderung die Zeile noch nachzieht', async () => {
  await put(TICKET, withHead('status: >-\n  ready-for-agent'))
  await change({ kind: 'archive' })
  expect(await text(TICKET)).toBe(
    withHead('"status": archived\narchived_from: ready-for-agent', BODY.replace('ready-for-human', 'archived'))
  )
  await change({ kind: 'restore' })
  expect(await text(TICKET)).toBe(
    withHead('"status": ready-for-agent', BODY.replace('ready-for-human', 'ready-for-agent'))
  )
})

it('auch nach einem Verschieben, das den Text nicht anfasst', async () => {
  await put(TICKET, withHead('status: ready-for-agent\nstage: >-\n  build'))
  await change({ kind: 'stage', stage: 'verify' })
  expect(await text(TICKET)).toBe(withHead('status: ready-for-agent\n"stage": verify'))
  await change({ kind: 'archive' })
  expect(await statuses(TICKET)).toEqual({ head: 'archived', line: 'archived' })
})

it('auch wenn mit dem Status die letzte fremde Zeile wegfällt', async () => {
  await put(TICKET, withHead('status: ready-for-agent\nstage: build # warum'))
  await change({ kind: 'status', status: 'needs-info' })
  expect(await text(TICKET)).toBe(withHead('"status": needs-info', BODY.replace('ready-for-human', 'needs-info')))
})

describe('löscht nie Text des Nutzers (TK4)', () => {
  const NOTED = '# 01: A\n\n**Status:** ready-for-agent — wartet auf Freigabe von Kim, siehe PR 12\n\nText\n'
  const PROSE =
    '# 01: A\n\nText\n\n## Stand\n\nStatus: Die Datenbank ist migriert, es fehlt noch der Rückweg.\n\nMehr\n'
  const FOREIGN = 'status: ready-for-agent\nstage: ready # warum'

  it.each([NOTED, PROSE])('das Verschieben und das Verknüpfen fassen den Text nicht an: %j', async (body) => {
    for (const step of [
      { kind: 'stage', stage: 'verify' },
      { kind: 'linkSession', sessionId: sessionIdFrom('0198c7de-0000-7000-8000-000000000001')!, stage: 'verify' }
    ] satisfies Change[]) {
      await put(TICKET, withHead(FOREIGN, body))
      await change(step)
      expect(splitHead(await text(TICKET))!.body).toBe(body)
    }
  })

  it('ein neuer Status ersetzt nur das Statuswort, die Notiz dahinter bleibt', async () => {
    for (const head of [FOREIGN, '{ status: ready-for-agent }']) {
      await put(TICKET, withHead(head, NOTED))
      await change({ kind: 'archive' })
      expect(splitHead(await text(TICKET))!.body).toBe(NOTED.replace('ready-for-agent', 'archived'))
      await change({ kind: 'restore' })
      expect(splitHead(await text(TICKET))!.body).toBe(NOTED)
    }
  })

  it('Prosa mit „Status:“ und ein Status in einem anderen Abschnitt sind keine Statuszeile', async () => {
    const other = '# 01: A\n\nStatus: Die Datenbank ist migriert\n\n## Stand\n\nStatus: resolved, siehe unten\n'
    for (const body of [PROSE, other]) {
      await put(TICKET, withHead(FOREIGN, body))
      await change({ kind: 'archive' })
      expect(splitHead(await text(TICKET))!.body).toBe(body)
    }
  })

  it('auch ohne Status im Kopf bleibt Prosa stehen, und die Statuszeile kommt unter den Titel', async () => {
    const withStatus = (status: string) => PROSE.replace('# 01: A\n', `# 01: A\n\n**Status:** ${status}\n`)
    for (const head of ['title: A', '{ title: A }']) {
      await put(TICKET, withHead(head, PROSE))
      expect((await ticketAt(TICKET)).status).toBe('')
      await change({ kind: 'archive' })
      expect(splitHead(await text(TICKET))!.body).toBe(withStatus('archived'))
      await change({ kind: 'restore' })
      expect(splitHead(await text(TICKET))!.body).toBe(withStatus('needs-triage'))
    }
  })

  it('eine Notiz, die jemand hinter den neuen Status schrieb, übersteht den Rückweg', async () => {
    await put(TICKET, '---\narchived_from: ready-for-agent\n---\n# 01: A\n\n**Status:** archived — doppelt zu 07\n')
    await change({ kind: 'restore' })
    expect(await text(TICKET)).toBe('# 01: A\n\n**Status:** ready-for-agent — doppelt zu 07\n')
    await put(SPEC, '# A\n\n**Status:** active — bis Mai\n')
    expect((await setFeatureSunset(write(), { feature: 'a', reason: '' })).kind).toBe('saved')
    expect(await text(SPEC)).toBe('# A\n\n**Status:** sunset — bis Mai\n')
  })
})

it('ein Kopf in der eigenen Form lässt den Text wie bisher', async () => {
  await put(TICKET, withHead('status: ready-for-agent'))
  await change({ kind: 'archive' })
  expect(await text(TICKET)).toBe(withHead('status: archived\narchived_from: ready-for-agent'))
  await change({ kind: 'restore' })
  expect(await text(TICKET)).toBe(withHead('status: ready-for-agent'))
})
