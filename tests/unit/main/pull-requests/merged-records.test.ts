/** Der Abgleich trägt einen Merge nach und lässt die verknüpften Tickets stehen (remote-control/530). */
import { expect, it } from 'vitest'
import { memoryFiles } from '@tests/fakes/memory-files'
import { fakeGit } from '@tests/fakes/git'
import { absolutePath, entryPath } from '@src/shared/brands'
import { scan } from '@src/main/pull-requests/files'
import { recordMerges } from '@src/main/pull-requests/merged-records'
import { newRecord, writeRecord } from '@src/main/pull-requests/records'
import { parseRecord } from '@src/shared/pull-request-record'

it('behält das Feld `tickets`, auch wenn die Beschreibung andere nennt', async () => {
  const root = absolutePath('/shop')
  const path = '.minimap/pull-requests/csv.md'
  const linked = '.scratch/export/issues/01-csv.md'
  const platform = {
    ...{ kind: 'azure-devops' as const, repository: 'shop/shop/app', number: 12, draft: false, head: 'a'.repeat(40) },
    ...{ url: 'https://dev.azure.com/shop/shop/_git/app/pullrequest/12', labels: [], author: 'kim' }
  }
  const draft = { contextId: 'c', title: 'CSV', branch: 'csv', base: 'main', tickets: [] }
  const description = '## Tickets\n\n- `.scratch/export/issues/09-alt.md`\n'
  const pr = { ...newRecord('csv', { ...draft, description }), platform }
  const first = writeRecord(pr)
  const listed = writeRecord({ ...pr, tickets: [linked] }, { ...parseRecord(first)!, listed: true })
  const files = memoryFiles({ [path]: listed })
  await recordMerges(files, await scan(files, root, fakeGit()), [{ ...pr, merged: true, closed: true }])
  const read = await files.readText(root, entryPath(path))
  expect('text' in read && parseRecord(read.text)?.item).toMatchObject({ merged: true, tickets: [linked] })
})
