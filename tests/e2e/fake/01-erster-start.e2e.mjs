import { expect, inPage, test } from '../support/harness.mjs'
import { host } from '../support/driver.mjs'
import { isMac } from '../support/shared.mjs'

// Der erste Fall des Laufs, mit dem ersten Fenster. Eine Prüfung ohne Auslöser durch den Nutzer:
// übergeben an technik/218 (Eigenschaften). Den Rest der Datei hat technik/207 nach
// tests/e2e/jobs/01-projekt-aufnehmen/ gezogen.
test.describe('Erster Start ohne claude', () => {
  test('das Fenster misst wie in der CI 1024 × 684 (technik/191)', async () => {
    // Fenster und Inhalt: Der Rahmen hat keine Titelleiste des Systems, beide Maße fallen zusammen.
    // macOS kürzt die Höhe auf den Arbeitsbereich des Bildschirms (in der CI gemessen: 681).
    const height = (measured) => (isMac ? measured >= 670 && measured <= 684 : measured === 684)
    const [width, outer] = (await host.window.size({ containing: '' })) ?? []
    const [innerWidth, inner] = await inPage(() => [window.innerWidth, window.innerHeight])
    expect([width, innerWidth, inner]).toEqual([1024, 1024, outer])
    expect(height(outer), `Höhe ${outer}`).toBe(true)
  })
})
