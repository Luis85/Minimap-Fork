import { expect, it } from 'vitest'
import { withReleaseNotes } from '@src/main/app/update-parts'
import { fakeUpdater, release } from '@tests/fakes/updater'

it('wandelt nur HTML-Notizen des GitHub-Feeds in Markdown für die Vorschau um', async () => {
  const port = fakeUpdater()
  const updater = withReleaseNotes(port)
  port.check.mockResolvedValueOnce({
    value: { ...release, notes: '<p><strong>Neu</strong> <a href="https://example.org/a">Hilfe</a></p>' }
  })
  const result = await updater.check(false)
  expect(result).toMatchObject({ value: { notes: expect.stringContaining('**Neu**') } })
  expect(result).toMatchObject({ value: { notes: expect.stringContaining('[Hilfe]') } })
  expect(await updater.check(false)).toEqual({ value: release })
})

it('erhält bei HTML aus Atom die Gliederung und den Link zum Vergleich, aber keine verborgenen Inhalte', async () => {
  const port = fakeUpdater()
  const notes = [
    '  <h2>Neu &amp; verbessert</h2>',
    '<ul><li><code>v2</code> lesen</li><li><a href="javascript:alert(1)">Hinweis</a></li></ul>',
    '<script>verborgen</script>',
    '<p><a href="https://github.com/org/repo/compare/v1...v2">Vergleich</a></p>'
  ].join('\n')
  port.check.mockResolvedValue({ value: { ...release, notes } })
  expect(await withReleaseNotes(port).check(true)).toEqual({
    value: {
      ...release,
      notes:
        '#### Neu & verbessert\n\n- `v2` lesen\n- Hinweis\n\n[Vergleich](https://github.com/org/repo/compare/v1...v2)'
    }
  })
  expect(port.check).toHaveBeenCalledWith(true)
})

it('lässt Markdown aus dem Manifest auch mit eingebetteten HTML-Beispielen unverändert', async () => {
  const port = fakeUpdater()
  const value = { ...release, notes: '<!-- Hinweis -->\n## Neu\n\n- **Text**\n\n```html\n<p>Beispiel</p>\n```' }
  port.check.mockResolvedValue({ value })
  expect(await withReleaseNotes(port).check(false)).toEqual({ value })
})

it('reicht eine fehlende Aktualisierung und den Fehlergrund unverändert durch', async () => {
  const port = fakeUpdater()
  const updater = withReleaseNotes(port)
  port.check.mockResolvedValueOnce({ value: null }).mockResolvedValueOnce({ reason: 'offline' })
  expect(await updater.check(false)).toEqual({ value: null })
  expect(await updater.check(false)).toEqual({ reason: 'offline' })
})

it.each(['<!-- Änderung -->', '<hr>'])('erkennt GitHub-HTML nach %s', async (start) => {
  const port = fakeUpdater()
  port.check.mockResolvedValue({ value: { ...release, notes: start + '\n<p><strong>Neu</strong></p>' } })
  expect(await withReleaseNotes(port).check(true)).toMatchObject({
    value: { notes: expect.stringContaining('**Neu**') }
  })
})
