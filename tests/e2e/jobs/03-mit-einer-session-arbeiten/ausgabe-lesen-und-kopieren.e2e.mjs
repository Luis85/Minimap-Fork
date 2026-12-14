// Job 03 „Mit einer Session arbeiten“, Use Case 4 (job.md). Die lange Ausgabe kommt am Eingang des
// Renderers an, wie von der PTY, damit die Folge auf jeder Plattform dieselbe ist (terminal/69).
import { Key, expect, inPage, keys, test } from '../../support/harness.mjs'
import { host } from '../../support/driver.mjs'
import { isMac } from '../../support/shared.mjs'
import { nordlicht } from '../../support/nordlicht.mjs'
import { ausgangslage, openTile, terminalInput, terminalText } from './ausgangslage.mjs'

const title = 'Unicode-Auswahl'
const terminalHost = '.fullscreen:not(.hidden) .terminal-frame .host'
const longLine = 'Auswahl 漢字 é 🧭 ' + 'z'.repeat(290) + ' Ende'
const anchor = 'Anker 1120'
const narrow = 1030
const wide = 1280
const height = 800

/** Schreibt Ausgabe in das Terminal im Vollbild, Stück für Stück. */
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

nordlicht(({ openProject }) => {
  test.describe('Mit einer Session arbeiten › Ausgabe lesen und kopieren', () => {
    const { runInBackground } = ausgangslage({ clipboard: true })

    test('Lange Ausgabe bleibt beim Lesen stehen, die umgebrochene Zeile kommt ganz in die Zwischenablage', async () => {
      let before

      await test.step('Umgebung Nordlicht öffnen, Kachel der Session öffnen', async () => {
        await runInBackground({ attachId: 'unicode03', id: '00000000-0000-4000-8000-000000000069', name: title })
        await openProject()
        await host.viewport.set(narrow, height)
        await openTile(title).click()
        // Das Bild von attach steht, erst dann kommt die Ausgabe dazu.
        await expect.poll(() => terminalText()).toContain('Bereit.')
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

      await test.step('Fenster breiter und wieder schmal', async () => {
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
        expect(selected).toEqual({ rows: expect.any(Number), selection: longLine })
        expect(selected?.rows).toBeGreaterThan(1)
      })

      await test.step(isMac ? 'Cmd+C' : 'Strg+C', async () => {
        await expect(terminalInput()).toBeFocused()
        await host.clipboard.clear()
        if (isMac) await inPage(() => document.execCommand('copy'))
        else await keys(Key.Ctrl, 'c')
        await expect.poll(async () => (await host.clipboard.read()).trimEnd()).toBe(longLine)
      })
    })
  })
})
