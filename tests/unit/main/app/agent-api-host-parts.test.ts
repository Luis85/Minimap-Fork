/** Wo die Agenten-API auf dem echten System speichert (agenten-zugriff/45): Dateinamen, die `docs/breaking-changes.md` zusagt. */
import { mkdtempSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it, onTestFinished } from 'vitest'
import type { AppFiles } from '@src/main/host'
import { agentApiHostParts } from '@src/main/app/agent-api-host-parts'

it('das Journal der Erteilungen liegt in den Nutzerdaten unter agent-api/', () => {
  const userData = mkdtempSync(join(tmpdir(), 'minimap-nutzerdaten-'))
  onTestFinished(() => rmSync(userData, { recursive: true, force: true }))
  const appFiles = { file: (...path: string[]) => join(userData, ...path) } as unknown as AppFiles
  const journal = agentApiHostParts('linux', '/app/out/main/index.js').grantJournalFile(appFiles)
  expect(journal.append([{ kind: 'began', at: 1 }])).toEqual({ ok: true })
  expect(readdirSync(join(userData, 'agent-api'))).toEqual(['grants-0001.jsonl'])
})
