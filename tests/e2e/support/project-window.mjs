// Das Fenster der Umgebung „Polarstern“ der zweiten Stufe (tests/e2e/run.mjs, `prepareReal`): Die
// Gäste des Studios laden nur in einem Fenster mit Umgebung (design-studio/11).
import { join } from 'node:path'
import { e2eRoot, find, switchTo, waitUntil, windows } from './harness.mjs'
import { host } from './driver.mjs'

/** Der Ordner der Umgebung. */
export const projectFolder = join(e2eRoot, 'Polarstern')

/**
 * Macht das Fenster der Umgebung zum aktuellen; ist es zu, öffnet es die Startseite `start`.
 * Liefert das Fenster.
 */
export async function openProject(start) {
  const open = windows().find((candidate) => candidate !== start)
  if (open) return switchTo(open)
  await switchTo(start)
  const known = windows()
  await find('button*=Polarstern').click()
  const project = await waitUntil(() => windows().find((candidate) => !known.includes(candidate)), {
    timeoutMsg: 'Die Umgebung öffnete kein Fenster.'
  })
  return switchTo(project)
}

/** Schließt das Fenster der Umgebung, wenn es offen ist, und geht zur Startseite zurück. */
export async function closeProject(start) {
  if (windows().some((candidate) => candidate !== start)) await host.window.close('Polarstern')
  await waitUntil(() => windows().length === 1, { timeoutMsg: 'Das Fenster der Umgebung blieb offen.' })
  await switchTo(start)
}
