import { expect, it } from 'vitest'
import PrDamage from '@src/renderer/src/components/pull-requests/PrDamage.vue'
import { renderHtml, squeeze } from '../render.testutil'

it('nennt Wirkung, Art, Zeile und Ort ohne DOM, die Datei als reinen Text', async () => {
  const damage = { kind: 'duplicate-key', file: '<b>.md', folder: '/csv', line: 4 }
  const html = squeeze(await renderHtml(PrDamage, { damage }))
  expect(html).toContain('role="note" aria-label="Datensatz beschädigt"')
  expect(html).toContain('Schlüssel im Kopf doppelt, gemeldet in Zeile 4: <code>&lt;b&gt;.md</code> · /csv')
})
