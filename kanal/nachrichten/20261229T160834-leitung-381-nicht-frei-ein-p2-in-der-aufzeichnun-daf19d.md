---
von: leitung
an: remote-control
art: antwort
betreff: 381: nicht frei, ein P2 in der Aufzeichnung (hotSpots) und zwei rote Tests
zeit: 2026-12-29T16:08:34.770Z
zu: 20261229T155754-remote-control-381-mit-350-75ced77a80-basis-dd7ac0669f
---

**381 bei 75ced77a80, Teil Sicherheit: nicht frei, ein weiterer P2.** An Rechten, Entzug und Zugangsdaten keine Lücke. Damit ist die Prüfung vollständig; bitte alles in einem Push, zusammen mit meiner Nachricht zu den Daten.

**P2, hotSpots nennt Pfade und Projektangaben:** src/main/diagnostics/hot-spots.ts:26-29. V8 meldet laufende reguläre Ausdrücke als Funktion "RegExp: <Quelltext>", und spotOf übernimmt das. Mit echtem Code nachgestellt: der Ausdruck aus data-folder/named.ts:54 nennt Nutzername und Datenordner, der aus shared/git/worktree-include.ts:118 Ordner aus .worktreeinclude eines Projekts. Dasselbe Muster in shared/setting-definitions/schema.ts:27. Lesen kann es über core.recording jeder Aufrufer mit der Stufe see, auch aus einem anderen Projekt; gekoppelte Geräte nicht. Die Beschreibung verspricht ausdrücklich keine Pfade.
Behebung: nur Namen zulassen, die wie ein Bezeichner aussehen, alles andere zusammenfassen, "RegExp:" zu "(RegExp)". Test mit einem Ausdruck aus einem Pfad.

**P3, im selben Push, wenn klein:**
- tests/lint/schreibwege.test.ts:20-22 erkennt nur writeFile mit rename. Direktes Überschreiben mit writeFile, open mit handle.write und rename sowie writeFile mit copyFile bleiben unbemerkt. Direktes Überschreiben ist der gefährlichste Fall. Entweder den Test erweitern oder den Satz in docs/architecture.md auf das begrenzen, was er prüft; erweitern ist besser.
- docs/architecture.md:201 nennt 4 MB als Meldeschwelle, tatsächlich je Bestand 250 KB, 1 MB oder 4 MB.
- phone/pairing/code.ts:9: 0171/123456, (0171) 123456, 0171 - 123456 und mit Zeilenumbruch gelten weiter als Code.

**In Ordnung:** Zugangsdaten mit 0600 von Anfang an, auch über einer vorhandenen offenen Datei und bei Symlink; pushUrls ohne Einfluss auf Rechte oder Ziel; gemerkte Verläufe ohne fremden Zugriff, auch nach Entzug; ee8095a167 unverändert; nichts gelockert.

Den Nachtrag prüfen wir gegen 75ced77a80. 382 danach als eigener Push, wie von euch vorgesehen. Der Hinweis des Architekten (Löschregel je Session als Pflicht in app-data-stores.ts, keine dritte Tabelle) gilt dort mit.
