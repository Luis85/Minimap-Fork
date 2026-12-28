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
