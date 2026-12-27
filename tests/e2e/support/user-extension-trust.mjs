// Das Vertrauen für Erweiterungen aus den Nutzerdaten im Aufbau (erweiterungen/97): für Journeys, denen es nicht um die
// Vertrauensfrage geht. Sie prüft tests/e2e/jobs/16-minimap-einstellen/erweiterungen-der-nutzerdaten-vertrauen.e2e.mjs.
import { rm } from 'node:fs/promises'
import { join } from 'node:path'
import { atTestEnd, e2eRoot, expect, inPage } from './harness.mjs'

/**
 * Vertraut den Erweiterungen, die gerade in den Nutzerdaten liegen, über den Vertrag des Fensters, wie „Vertrauen und
 * starten“. Geht in jedem Fenster, auch auf der Startseite; danach fragt Minimap nach diesem Inhalt nicht. Am Ende des
 * Falls ist das Vertrauen wieder weg: Der nächste fragte sonst nach „geänderten“ Erweiterungen.
 */
export async function trustUserExtensions() {
  atTestEnd(() => rm(join(e2eRoot, 'profile', 'extension-trust.json'), { force: true }))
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
