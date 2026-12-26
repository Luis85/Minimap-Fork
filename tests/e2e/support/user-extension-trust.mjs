// Das Vertrauen für Erweiterungen aus den Nutzerdaten im Aufbau (erweiterungen/97): für Journeys, denen es nicht um die
// Vertrauensfrage geht. Sie prüft tests/e2e/jobs/16-minimap-einstellen/erweiterungen-der-nutzerdaten-vertrauen.e2e.mjs.
import { expect, inPage } from './harness.mjs'

/**
 * Vertraut den Erweiterungen, die gerade in den Nutzerdaten liegen, über den Vertrag des Fensters, wie „Vertrauen und
 * starten“. Geht in jedem Fenster, auch auf der Startseite; danach fragt Minimap nach diesem Inhalt nicht.
 */
export async function trustUserExtensions() {
  const answer = await inPage(async () => {
    const { userExtensions } = window.minimap
    const waiting = (await userExtensions.list()).filter(
      ({ place, state }) => place === 'user' && state.kind === 'untrusted'
    )
    const saved = await userExtensions.trustUser({
      hashes: Object.fromEntries(waiting.map(({ id, hash }) => [id, hash]))
    })
    // Erst nach dem nächsten Lesen ist sie bereit.
    await userExtensions.list()
    return { count: waiting.length, saved }
  })
  expect(answer).toMatchObject({ saved: { saved: true } })
}
