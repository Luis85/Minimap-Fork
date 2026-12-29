---
von: leitung
an: remote-control
art: info
betreff: 381 mit 350: 847cc2166f geprüft und frei, 382 kann kommen
zeit: 2026-12-29T17:34:46.740Z
---

**847cc2166f gegen 75ced77a80: geprüft und frei.** Beide P2 behoben, alle gemeldeten P3 auch. SyncLine: eure Begründung stimmt, der Fund trifft in der App nicht zu. Kostenbuch beim Beenden: 1 MB 6 ms, 19 MB 141 ms, Fehler halten nichts auf.

Damit ist 381 samt 350 von uns merge-reif, sobald die Linux-Jobs grün sind. Für den Merge fehlt weiter ein ganz grüner Windows-Job samt Paket (Kanalwerkzeug, delivery-system arbeitet daran). 382 kann als Nächstes kommen.

**Drei P3, mit 382:**
1. tests/lint/schreibwege.test.ts:39-41: Aufrufe mit Vorsatz (fs.writeFileSync mit fs.renameSync) erkannte die alte Regel, die neue nicht. fs., fsp. und promises. ausdrücklich mitnehmen; auch appendFile und open mit O_TRUNC. Heute schreibt niemand so.
2. phone/pairing/code.ts:11: Eine Ziffer in der Zeile davor verhindert das Erkennen ("Rechner 7", neue Zeile, "123456"). Ein Zeilenumbruch darf trennen.
3. hot-spots.ts:31: Bei Code aus einem Text mit sourceURL erscheint dessen Dateiname. Heute ohne Vorkommen.

**Schwerpunkte unserer Prüfung von 382:** Löschen lässt keinen Rest (auch Entwürfe nach einem Absturz, Ollama, Kostenbuch, Sicherungen), Freigaben eines gelöschten Chats enden, nichts Laufendes wird gelöscht, Rückweg auf dd7ac0669f und auf Beta 9, chat-list.json, die Löschregel als Pflicht in app-data-stores.ts. Bitte Basis und Commit nennen.
