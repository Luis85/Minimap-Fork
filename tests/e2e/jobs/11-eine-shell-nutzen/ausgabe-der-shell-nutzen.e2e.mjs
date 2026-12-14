// Job 11 „Eine Shell nutzen“, Use Case 5 (job.md), übernommen von technik/209 (69-terminals-ausgabe-links).
// Die Ausgabe kommt am Eingang des Renderers an, wie von der PTY, damit die Folge auf jeder Plattform dieselbe
// ist (terminal/69). Den Browser ersetzt `host.mockShell('openUrl')`.
import { Key, byRole, exists, expect, find, inPage, keys, pointer, test } from '../../support/harness.mjs'
import { host } from '../../support/driver.mjs'
import { isMac, preview } from '../../support/shared.mjs'
import { nordlicht } from '../../support/nordlicht.mjs'
import { ausgangslage, bufferText, newTerminal, shellInput, shellPane } from './ausgangslage.mjs'

const terminalHost = '.shell-pane .stage .host'
const longLine = 'Auswahl 漢字 é 🧭 ' + 'z'.repeat(290) + ' Ende'
const anchor = 'Anker 1120'
const narrow = 1030
const wide = 1280
const height = 800

/** Umgebung Nordlicht öffnen und eine Shell starten; sie meldet sich mit der Tastatur darin. */
async function openShell(openProject) {
  await openProject()
  // Im Reiter „Sessions“ hieße auch das Plus der Gruppe „Terminals“ so.
  await byRole('tab', 'Dateien').click()
  await newTerminal().click()
  await expect.poll(bufferText).toContain('fake$')
}

/** Schreibt Ausgabe in das Terminal der Shell im Feld, Stück für Stück. */
const writeOutput = (...chunks) =>
  inPage(
    async ({ selector, chunks }) => {
      const terminal = document.querySelector(selector)?.minimapTerminal
      if (!terminal) throw new Error('Das Terminal fehlt.')
      for (const chunk of chunks) await new Promise((done) => terminal.write(chunk, done))
    },
    { selector: terminalHost, chunks }
  )

/** Wo der Anker relativ zum sichtbaren Ausschnitt steht; mit `seek` scrollt es vorher zu ihm. */
const scrollState = (seek = false) =>
  inPage(
    ({ selector, anchor, seek }) => {
      const terminal = document.querySelector(selector)?.minimapTerminal
      const buffer = terminal?.buffer.active
      if (!buffer) return null
      let anchorRow = 0
      while (anchorRow < buffer.length && buffer.getLine(anchorRow)?.translateToString(true) !== anchor) anchorRow += 1
      if (seek && anchorRow < buffer.length) terminal.scrollToLine(anchorRow)
      return {
        cols: terminal.cols,
        top: buffer.getLine(buffer.viewportY)?.translateToString(true),
        scrolledBack: buffer.viewportY > 0 && buffer.viewportY < buffer.baseY,
        anchorOffset: anchorRow < buffer.length ? anchorRow - buffer.viewportY : null
      }
    },
    { selector: terminalHost, anchor, seek }
  )

/** Wählt die lange Zeile im sichtbaren Ausschnitt aus, über alle ihre umgebrochenen Zeilen. */
const selectLongLine = () =>
  inPage((selector) => {
    const terminal = document.querySelector(selector)?.minimapTerminal
    const buffer = terminal?.buffer.active
    for (let row = buffer?.viewportY ?? 0; buffer && row < buffer.viewportY + terminal.rows; row += 1) {
      if (!buffer.getLine(row)?.translateToString(true).startsWith('Auswahl ')) continue
      let last = row
      while (buffer.getLine(last + 1)?.isWrapped) last += 1
      terminal.focus()
      terminal.selectLines(row, last)
      return { rows: last - row + 1, selection: terminal.getSelection().trimEnd() }
    }
    return null
  }, terminalHost)

/** Die Mitte eines Textes im Terminal der Shell, in Koordinaten des Fensters. */
const centerOf = (text) =>
  inPage(
    ({ selector, wanted }) => {
      // Aus Puffer und Zellgröße gerechnet: Zeilen im DOM gibt es nur unter Windows, unter macOS zeichnet WebGL.
      const element = document.querySelector(selector)
      const terminal = element?.minimapTerminal
      const cell = terminal?._core?._renderService?.dimensions?.css?.cell
      const screen = element?.querySelector('.xterm-screen')?.getBoundingClientRect()
      if (!terminal || !cell || !screen) return undefined
      const buffer = terminal.buffer.active
      for (let row = 0; row < terminal.rows; row += 1) {
        const at = (buffer.getLine(buffer.viewportY + row)?.translateToString(true) ?? '').indexOf(wanted)
        if (at < 0) continue
        return {
          x: Math.round(screen.x + (at + wanted.length / 2) * cell.width),
          y: Math.round(screen.y + (row + 0.5) * cell.height)
        }
      }
      return undefined
    },
    { selector: terminalHost, wanted: text }
  )

// ohne Namen: Den Handzeiger über einem Link setzt xterm als Klasse, ohne zugänglichen Namen.
const handPointer = () => find('.xterm-cursor-pointer', shellPane())

/** Fährt über `text`, erst daneben, dann darauf (xterm meldet das nur beim Wechsel der Zelle). */
async function hover(text) {
  const point = await centerOf(text)
  if (!point) throw new Error(`„${text}“ steht nicht im sichtbaren Puffer.`)
  await pointer.move(point.x + 300, point.y)
  await pointer.move(point.x, point.y, { duration: 50 })
  return point
}

/** Drücken und Loslassen auf derselben Stelle, wie xterm es für einen Link will. */
async function clickAt(point) {
  await pointer.move(point.x, point.y)
  await pointer.down()
  await pointer.up()
}

nordlicht(({ openProject }) => {
  test.describe('Eine Shell nutzen › Ausgabe der Shell nutzen', () => {
    ausgangslage({ clipboard: true })

    test('Lange Ausgabe bleibt beim Lesen stehen, die umgebrochene Zeile kommt ganz in die Zwischenablage', async () => {
      let before

      await test.step('Umgebung Nordlicht öffnen, „Neues Terminal“', async () => {
        await openShell(openProject)
        await host.viewport.set(narrow, height)
        await expect(shellInput()).toBeFocused()
      })

      await test.step('Lange Ausgabe kommt an, zur Stelle „Anker 1120“ scrollen', async () => {
        const initial = Array.from({ length: 1119 }, (_, i) => `Anker ${i + 1}\r\n`).join('')
        const tail = Array.from({ length: 80 }, (_, i) => `Danach ${i + 1}\r\n`).join('')
        // Eine UTF-16-Grenze liegt mitten im Emoji; beide Stücke kommen geordnet bei xterm.js an.
        const split = longLine.indexOf('🧭') + 1
        await writeOutput(
          `\r\n${initial}${anchor}\r\n${longLine.slice(0, split)}`,
          `${longLine.slice(split)}\r\n${tail}`
        )
        before = await scrollState(true)
        expect(before).toMatchObject({ top: anchor, scrolledBack: true })
      })

      await test.step('Weitere Ausgabe zieht den Leser nicht ans Ende', async () => {
        await writeOutput('Spätere Ausgabe\r\n')
        expect(await scrollState()).toMatchObject({ top: anchor })
      })

      await test.step('Fenster breiter und wieder schmal: die Stelle bleibt in der Nähe', async () => {
        await host.viewport.set(wide, height)
        await expect.poll(async () => (await scrollState())?.cols).toBeGreaterThan(before.cols)
        await host.viewport.set(narrow, height)
        await expect.poll(async () => (await scrollState())?.cols).toBe(before.cols)
        // Beim erneuten Umbrechen kann xterm.js den Ausschnitt um eine Zeile versetzen.
        expect(Math.abs((await scrollState())?.anchorOffset ?? Infinity)).toBeLessThanOrEqual(2)
      })

      await test.step('Die umgebrochene Zeile auswählen', async () => {
        await scrollState(true)
        const selected = await selectLongLine()
        expect({ wrapped: (selected?.rows ?? 0) > 1, selection: selected?.selection }).toEqual({
          wrapped: true,
          selection: longLine
        })
      })

      await test.step(isMac ? 'Cmd+C' : 'Strg+C', async () => {
        await expect(shellInput()).toBeFocused()
        await host.clipboard.clear()
        if (isMac) await inPage(() => document.execCommand('copy'))
        else await keys(Key.Ctrl, 'c')
        await expect.poll(async () => (await host.clipboard.read()).trimEnd()).toBe(longLine)
      })
    })

    test('Ein Web-Link öffnet im Browser, ein Dateipfad bleibt Text', async () => {
      const url = 'https://example.invalid/shell'
      const path = 'src/navigation.ts'
      const external = await host.mockShell('openUrl')
      try {
        await external.resolveWith(undefined)

        await test.step('Umgebung Nordlicht öffnen, „Neues Terminal“', async () => {
          await openShell(openProject)
          await expect(shellInput()).toBeFocused()
        })

        await test.step('Ausgabe mit einer Adresse und einem Pfad kommt an', async () => {
          await writeOutput(`\r\n${url}\r\n${path}\r\n`)
          await expect.poll(() => centerOf(path)).toBeDefined()
        })

        await test.step('Über die Adresse fahren: Handzeiger', async () => {
          await expect
            .poll(async () => {
              await hover(url)
              return exists(handPointer())
            })
            .toBe(true)
        })

        await test.step('Klicken: der Browser bekommt die Adresse', async () => {
          await clickAt(await centerOf(url))
          await expect.poll(() => external.calls()).toEqual([[url]])
        })

        await test.step('Über den Pfad fahren und klicken: kein Handzeiger', async () => {
          await clickAt(await hover(path))
          await expect(handPointer()).toHaveCount(0)
        })

        await test.step('Noch einmal die Adresse klicken: der Browser bekommt sie wieder', async () => {
          await clickAt(await hover(url))
          await expect.poll(() => external.calls()).toEqual([[url], [url]])
        })

        await test.step('Der Pfad öffnete keine Datei', async () => {
          await expect(preview()).toHaveCount(0)
        })
      } finally {
        await external.restore()
      }
    })
  })
})
