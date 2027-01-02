/** Eingaben der schreibenden Dateioperationen und die Grenze zum Datei-Port (dateien/94). */
import { expect, it, vi } from 'vitest'
import { fileWriteHandlers } from '@src/main/agent-api/files/write-handlers'
import type { FileWriting } from '@src/main/ports/file-writing'
import { absolutePath } from '@src/shared/brands'
import { flagsOf } from '@src/shared/agent-api/cli-flags'
import * as v from 'valibot'
import {
  filesDelete,
  filesExportDiagram,
  filesSave,
  filesSaveDocumentImage,
  filesSaveReviewNote
} from '@src/shared/agent-api/operations/write-files'

const path = 'README.md'

it('löscht ohne Angabe in den Papierkorb und kennt keine Bestätigung', () => {
  const paths = [path]
  expect(v.parse(filesDelete.input, { paths })).toEqual({ paths, permanent: false })
  expect(v.is(filesDelete.input, { paths, confirmed: true })).toBe(false)
})

it('verlangt beim Anlegen ausdrücklich null und überschreibt nur auf Wunsch', () => {
  const file = { path, text: '' }
  expect(v.is(filesSave.input, file)).toBe(false)
  expect(v.parse(filesSave.input, { ...file, expectedHash: null }).overwrite).toBe(false)
})

it('nimmt keine Rolle in einer Prüfnotiz entgegen', () => {
  const create = { action: 'create', path, body: 'Bitte prüfen.' }
  expect(v.is(filesSaveReviewNote.input, create)).toBe(true)
  expect(v.is(filesSaveReviewNote.input, { ...create, role: 'user' })).toBe(false)
})

it('nimmt Bilddaten nur als nicht leeres Base64 an', () => {
  const input = { path, directory: 'bilder', name: 'bild.png' }
  expect(v.is(filesSaveDocumentImage.input, { ...input, data: 'YQ==' })).toBe(true)
  for (const data of ['', 'YQ=', 'Y=Q=', '????', new Uint8Array([0])]) {
    expect(v.is(filesSaveDocumentImage.input, { ...input, data })).toBe(false)
  }
})

it('nennt auch die Felder einzelner Varianten an der CLI', () => {
  expect(flagsOf(filesExportDiagram).map((flag) => flag.name)).toEqual(
    expect.arrayContaining(['format', 'data', 'parts'])
  )
  expect(flagsOf(filesSaveReviewNote).map((flag) => flag.name)).toEqual(
    expect.arrayContaining(['action', 'body', 'status', 'anchor'])
  )
})

it('beginnt nach Abbruch kein Schreiben mehr', async () => {
  const fileWriting = vi.fn<FileWriting>()
  const handler = fileWriteHandlers({ fileWriting })['files.save']
  const environment = absolutePath('/projekt')
  const result = await handler.run({
    caller: { kind: 'plugin', id: 'probe', environment },
    scope: { environment, pageIncluded: true },
    signal: AbortSignal.abort(),
    input: v.parse(filesSave.input, { path, text: '', expectedHash: null })
  })
  expect(result).toEqual({ reason: 'operation-failed' })
  expect(fileWriting).not.toHaveBeenCalled()
})
