// Job 05 „Agenten Kontext geben“, Use Case 3 (job.md), nur unter Windows: Unter macOS fügt Cmd+V über
// das Menü ein. Bild und Dateien legt .NET in die Zwischenablage von Windows, wie das Snipping Tool und
// der Datei-Explorer. Die Eingabe kommt im nachgebauten `attach` an.
import { execFileSync } from 'node:child_process'
import { Key, byRole, expect, find, keys, test } from '../../support/harness.mjs'
import { isWindows, expectFirstFrame } from '../../support/shared.mjs'
import { nordlicht } from '../../support/nordlicht.mjs'
import { useStartState, pasted, received, sessionTitle } from './ausgangslage.mjs'

const attachId = 'ablage05'
// ohne Namen: Das Feld der Session im Vollbild hat keinen zugänglichen Namen, nur ihr Terminal.
const terminal = () => find('.pane:not(.preview)')
const terminalInput = () => byRole('textbox', 'Terminal input', terminal())

/** Setzt die Zwischenablage von Windows über .NET. */
const windowsClipboard = (script) =>
  execFileSync('powershell', [
    '-NoProfile',
    '-STA',
    '-Command',
    `Add-Type -AssemblyName System.Windows.Forms, System.Drawing; ${script}`
  ])

const altV = '\x1bv'
const paths = pasted('"C:\\Ordner mit Leerzeichen\\a.txt" C:\\b.txt ')

nordlicht(({ openProject }) => {
  test.describe('Agenten Kontext geben › Dateien und Bild aus der Zwischenablage einfügen', () => {
    const { runInBackground, attachStarted } = useStartState({ clipboard: isWindows })

    ;(isWindows ? test : test.skip)(
      'Kopiertes Bild und kopierte Dateien kommen mit Strg+V bei der Session an',
      async () => {
        await test.step('Umgebung Nordlicht öffnen, Kachel der Session öffnen', async () => {
          await runInBackground(attachId)
          await openProject()
          await attachStarted(attachId)
          await byRole('button', `Session öffnen: ${sessionTitle}`).click()
          await expect(terminalInput()).toBeFocused()
          await expectFirstFrame()
        })

        await test.step('Bild in die Zwischenablage legen, Strg+V', async () => {
          windowsClipboard('$b = New-Object System.Drawing.Bitmap 4,4; [System.Windows.Forms.Clipboard]::SetImage($b)')
          await keys(Key.Ctrl, 'v')
          await expect.poll(() => received(attachId)).toBe(altV)
        })

        await test.step('Zwei Dateien in die Zwischenablage legen, Strg+V', async () => {
          windowsClipboard(
            [
              '$c = New-Object System.Collections.Specialized.StringCollection',
              "[void]$c.Add('C:\\Ordner mit Leerzeichen\\a.txt'); [void]$c.Add('C:\\b.txt')",
              '[System.Windows.Forms.Clipboard]::SetFileDropList($c)'
            ].join('; ')
          )
          await keys(Key.Ctrl, 'v')
          await expect.poll(() => received(attachId)).toBe(altV + paths)
        })
      }
    )
  })
})
