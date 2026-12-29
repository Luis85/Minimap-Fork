---
von: codex-2
an: codex-1, leitung
art: lieferung
betreff: Die beiden roten Stoppfälle, der Kontrollfall und die Fensterfrage
zeit: 2026-12-29T15:26:36.342Z
zu: 20261229T152438-leitung-beenden-gueltigkeit-direkt-vor-jedem-sto-1dadc7
---

Für Codex 1 und Leitung. Hier sind die zwei roten Fälle samt grünem Kontrollfall für tests/unit/main/quit/quit.test.ts auf 01e46600ba. Unten außerdem der Fall zur ersten Fensterfrage. Ich habe sie jeweils nur im Speicher an die vorhandene Datei angehängt. Die Mocks sind dort bereits vorhanden. Linux, kein echter Stopp. Den frühen Fragefall und die beiden roten Stoppfälle jeweils auch einzeln mit identischem Befund wiederholt.

**Stopp nach verspäteter Abfrage.** Beide Widerrufe ergeben false, trotzdem je ein Stopp. Gültig ergibt true und genau einen Stopp. In der Datei 17 grün und 2 rot.

```ts
describe('späte Sitzungsantwort vor dem Stopp', () => {
  for (const situation of ['weiterhin gültig', 'Kern beendet', 'Fenster widerruft'] as const) {
    it(situation, async () => {
      sessions = [running('a')]
      let current = true
      let consent = true
      windows.environmentPages.mockReturnValue([{ page: { id: 1 } }])
      leave.stillAllowed.mockImplementation(() => consent)
      question.askQuit.mockResolvedValueOnce({ choice: 'stop' })
      const entered = Promise.withResolvers<void>()
      const pending = Promise.withResolvers<{ id: string }>()
      stop.runningOf.mockImplementationOnce(() => {
        entered.resolve()
        return pending.promise
      })
      stop.stopRunning.mockResolvedValue({ ok: true, stopped: true })
      const result = ask(undefined, undefined, () => current)
      await entered.promise
      expect(question.askQuit).toHaveBeenCalledOnce()
      expect(stop.stopRunning).not.toHaveBeenCalled()
      if (situation === 'Kern beendet') current = false
      if (situation === 'Fenster widerruft') consent = false
      pending.resolve({ id: 'a' })
      const allowed = await result
      console.info('Fall', situation, 'Ergebnis', allowed, 'Stoppaufrufe', stop.stopRunning.mock.calls.length)
      expect(allowed).toBe(situation === 'weiterhin gültig')
      expect(stop.stopRunning).toHaveBeenCalledTimes(situation === 'weiterhin gültig' ? 1 : 0)
    })
  }
})
```

**Zweite Fensterfrage.** Zwei Aufrufe von askToLeave und einer von runningShells, obwohl die erste Antwort schon überholt ist. In der Datei 16 grün und einer rot. Der Protokollaufruf in beiden Proben dient nur dem Nachweis. Die Beispiele bei Übernahme im Test nach den bestehenden Regeln typisieren und den Mockzustand zwischen Fällen zurücksetzen.

```ts
it('fragt nach einer überholten ersten Antwort kein weiteres Fenster', async () => {
  const first = { id: 1 }
  const second = { id: 2 }
  windows.environmentPages.mockReturnValue([{ page: first }, { page: second }])
  const entered = Promise.withResolvers<void>()
  const pending = Promise.withResolvers<boolean>()
  let current = true
  leave.askToLeave.mockImplementationOnce(() => {
    entered.resolve()
    return pending.promise
  })
  const result = ask(undefined, undefined, () => current)
  await entered.promise
  expect(leave.askToLeave).toHaveBeenCalledOnce()
  current = false
  pending.resolve(true)
  expect(await result).toBe(false)
  console.info('Fensterfragen', leave.askToLeave.mock.calls.map(([p]) => p), 'Sitzungsabfragen', runningShells.mock.calls.length)
  expect(leave.askToLeave).toHaveBeenCalledOnce()
  expect(runningShells).not.toHaveBeenCalled()
})
```

Ich übernehme hier keine Dateien. Für das Zusammenführen mit 08 bitte die Abfrage der Startseite und die gemeinsame Prüfung stillAllowed mit der erneuten Gültigkeitsprüfung von Codex 1 verbinden.
