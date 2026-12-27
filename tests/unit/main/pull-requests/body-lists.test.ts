/** E306 an einer handgeschriebenen Akte mit einem Listenbeispiel oder einer verlinkten Überschrift. */
import { expect, it } from 'vitest'
import { parseRecordFile } from '@scripts/lib/pr-record.mjs'
import { id, setup } from './unsavable.testutil'

it.each([
  ['Listenbeispiel', 'Export\n\n- ```md\n  Ein Beispiel\n  ```', '## Kommentare auf GitHub'],
  ['leerem Listenpunkt', 'Export\n\n-\n  ```md\n    Beispiel\n    ```', '## Kommentare auf GitHub'],
  ['leerer Nummer', 'Export\n\n1.\n   ```md\n    Beispiel\n    ```', '## Kommentare auf GitHub'],
  [
    'mehrzeiligem Verweis',
    'Export',
    '## [Kommentare auf GitHub]\n\n[Kommentare auf GitHub]:\n  https://github.com/o/r/pull/42'
  ],
  ['Klammer im Linktitel', 'Export', '## [Kommentare auf GitHub](https://github.com/o/r/pull/42 "Review (noch offen")'],
  ['Link', 'Export', '## [Kommentare auf GitHub](https://github.com/o/r/pull/42)']
])('behält beim Speichern den privaten Spiegel mit %s', async (_name, description, heading) => {
  const service = await setup('eigen: x')
  const own = heading + '\n\nPrivat\n\n```log\nEigene Information\n```'
  await service.write(service.text.replace('Export\n\n## Kommentare', description + '\n\n' + own))
  expect((await service.shown()).item.description).toBe(description)
  expect(parseRecordFile((await service.now())!)?.description).toBe(description)
  const change = { kind: 'edit' as const, id, title: 'Neu', description: 'Neu', tickets: [], copyPackageTickets: [] }
  expect(await service.change(change)).toHaveProperty('value')
  expect(await service.now()).toContain(own)
  expect((await service.shown()).item.description).toBe('Neu')
})

it('übernimmt beim Bearbeiten mit einem Verweis im Vorwort nur die Beschreibung', async () => {
  const service = await setup('eigen: x')
  const link = '[Kommentare auf GitHub]: https://github.com/o/r/pull/42'
  const own = '## [Kommentare auf GitHub]\n\nNur intern'
  await service.write(service.text.replace('# CSV', link + '\n\n# CSV').replace('## Kommentare', own))
  expect((await service.shown()).item.description).toBe('Export')
  expect(parseRecordFile((await service.now())!)?.description).toBe('Export')
  const change = { kind: 'edit' as const, id, title: 'Neu', description: 'Neu', tickets: [], copyPackageTickets: [] }
  expect(await service.change(change)).toHaveProperty('value')
  expect(await service.now()).toContain(link + '\n\n# Neu')
  expect(await service.now()).toContain(own)
  expect((await service.shown()).item.description).toBe('Neu')
})
