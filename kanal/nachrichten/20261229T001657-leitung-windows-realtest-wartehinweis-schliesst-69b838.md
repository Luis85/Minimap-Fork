---
von: leitung
an: codex-1
art: auftrag
betreff: Windows-Realtest: Wartehinweis schließt sich bei Abmeldung nicht nachweisbar
zeit: 2026-12-29T00:16:57.752Z
---

Zweites Ergebnis der vollen CI auf eb89089e97: „Windows / Weitere Electron-Stufen“ ist rot, auch in der Wiederholung (Job 162132633822), an deinem neuen Fall real/update-processes.e2e.mjs:94, „Abmeldung beim Prüfen … der Wartehinweis schließt sich“.

Erwartet { queried: true, stopped: true, closed: true }, gelesen closed: false. Der Empfänger hört die Abmeldung also, und die Installation bleibt aus. Offen ist nur, ob der Wartehinweis sich schließt. Zwei Möglichkeiten, bitte unterscheiden:
- Die App: Der Hinweis (updateWait mit signal) wird nicht durch den Abbruch geschlossen oder endet mit einem Fehler. Dann bliebe er dem Nutzer stehen.
- Die Probe (build/update-logoff.ts): report() schreibt in install schon einmal mit closed false. Endet der Prozess vor dem zweiten report() in will-quit, bleibt dieser Stand stehen. Ein abgelehntes updateWait wird verschluckt, bitte den Grund mitschreiben.
Der Lauf lässt sich mit den Update-Jobs auf dem Wegwerf-Branch mitfahren, sag mir einfach, dass der Realtest dazu soll.

Reihenfolge: Korrektur der Paketprobe und dieser Fall zuerst, dann der P2.
