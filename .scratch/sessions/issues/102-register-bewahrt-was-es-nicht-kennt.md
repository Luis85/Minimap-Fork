---
stage: verify
---

# 102: Das Register bewahrt Einträge und Felder, die es nicht kennt

**What to build:** Steht im Register einer Session etwas, das diese Fassung von Minimap nicht kennt, bleibt es beim Speichern erhalten. Wer von einer neueren Fassung zurückgeht, verliert keine Session.

**Type:** bug

**Blocked by:** keine

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 5 · Entscheidungen 365 bis 376

**Anforderungen:** A24

Der Eintrag ist ein `v.strictObject` (`src/shared/sessions/session-record.ts`). Ein unbekanntes Feld oder Wort macht die ganze Zeile ungültig: `readSessionRecords` lässt sie weg, und `grouped` in `src/main/sessions/session-register.ts` schreibt den Ordner ohne sie zurück, auch bei jeder fremden Änderung. Der kommende Session-Kern (E365 bis E376) bringt neue Felder und Wörter. Der Schutz wirkt nur, wenn ihn schon die erste ausgelieferte Fassung hat; darum kommt dieses Ticket **vor** #369 in `main`.

## Abnahmekriterien

- [x] Eine Zeile mit unbekanntem Feld bleibt nutzbar, wenn alles Bekannte stimmt; das Feld steht nach dem Speichern unverändert da, auch in `backend`, `place` und `origin`.
  - Prüfung: critical · Test je Ebene, mit eigener Änderung an derselben Zeile · manual
- [x] Eine Zeile, die nicht lesbar ist (unbekanntes Wort, kaputter Wert), steht nach jedem Speichern unverändert da, auch nach dem Aufräumen alter Einträge.
  - Prüfung: critical · Test mit Änderungen an anderen Zeilen desselben Ordners und an anderen Ordnern · manual
- [x] Zu einer nicht lesbaren Zeile entsteht kein zweiter Schreiber: Solange ihre Kennungen lesbar sind, gilt die Session als unklar und wird nicht neu vergeben.
  - Prüfung: critical · Test, der diese Session starten oder fortsetzen will · manual
- [x] Entfernt der Nutzer einen Ordner oder löscht eine Session, gehen auch ihre unlesbaren Zeilen mit; unbegrenzt wächst die Datei nicht.
  - Prüfung: standard · Test · manual
- [x] `turnOwners` und die alten Tabellen unter `links` in derselben Datei verhalten sich ebenso.
  - Prüfung: standard · Test · manual

## Comments

- 2026-12-28: Angelegt nach dem Schnitt des Architekten, von der Leitung am Code bestätigt (`grouped`, `readSessionRecords`).
- 2026-12-28: Gebaut. Im Speicher stehen nur Felder, die diese Fassung kennt; beim Speichern kommen die übrigen je Ebene aus der Datei dazu (`withUnknown`). So gilt auch, was eine andere Fassung inzwischen dort änderte, und kein unbekanntes Feld geht an Fenster oder Agenten. Lesen und Eintragen der Zeilen steht jetzt in `src/main/sessions/stored-rows.ts`.
- 2026-12-28, zum dritten Kriterium: Zu jeder unlesbaren Zeile mit lesbarer Kennung steht ein unklarer Eintrag im Speicher (`unread-records.ts`), der nie in die Datei kommt. Er sperrt die Kennung der Session und jede des Anbieters, auch eine, die dieser erst später als Nachfolger nennt. Keine Meldung und keine Bestätigung im Fenster („früherer Prozess ist beendet“) hebt ihn auf. Wird die Zeile im Lauf unlesbar, endet erst der eigene Schreiber, dann gilt die Sperre. Das gilt auch für Sessions der Claude CLI: Meldet die CLI ihr Ende, bleibt sie trotzdem gesperrt.
- 2026-12-28, zum vierten: „Verlauf lokal löschen“ nimmt die unlesbare Zeile mit und gibt die Kennung frei (`forget`, eine Zeile in `native-sessions.ts`). Eine Session der Claude CLI löscht Minimap nicht; ihre Zeile geht mit dem Ordner oder wird in der neueren Fassung wieder lesbar. Die Datei wächst nicht, weil diese Fassung keine unlesbare Zeile schreibt und keine zweite zur selben Session anlegt.
- 2026-12-28, zum fünften: `turnOwners` behält unbekannte Felder, Zuordnungen in unbekannter Form und alles zu unlesbaren Zeilen; eine Prozesskennung ohne Zeile geht weiter. In den Tabellen unter `links` bleiben unbekannte Felder und Einträge stehen, ebenso eine Liste in unbekannter Form; dafür ändern sich die Speicher für „automatisch“, Herkunft und Epics.
- 2026-12-28, Belege: `session-register.unread.test.ts` (acht Arten unlesbarer Zeilen, Merkmale je Ebene, Kette, Wechsel im Lauf, Aufräumen, nativer Chat, der fortsetzen und beauftragen will), `session-links.test.ts`, `folder-data.test.ts`. Auf dem alten Stand sind 34 der 37 Fälle in den ersten beiden Dateien rot. Nicht geprüft: Windows, macOS, die laufende App.
- 2026-12-28, Grenze: Erhöht eine Fassung `format` der Datei, liest diese hier gar nichts und schreibt nicht; dann weiß sie auch von keiner Sperre. Der Session-Kern muss darum bei `format: 1` bleiben, solange der Weg zurück offen sein soll.
- 2026-12-28, Prüfung der Leitung: Unbekannte Felder unter `writer` gingen verloren, auch in unberührten Zeilen; behoben, sie bleiben, solange `fence` und `by` gleich sind. Zweite Grenze: Steht unter einem Ordner etwas anderes als eine Liste, bleibt es, bis dort eine Session startet; dann ersetzt deren Zeile es. Nicht zu schreiben hieße, eine laufende Session zu verlieren. Der Session-Kern darf darum die Form je Ordner (eine Liste von Zeilen) nicht ändern.
- 2026-12-28, App-Tests der CI (`beenden-waehrend-sessions-laufen`, `agent-antwortet`): Die Änderungszeit einer Datei hat Nachkommastellen, das Register las nur ganze Zahlen. Seit diesem Ticket galt eine solche Zeile als unlesbar, und die Session blieb gesperrt; vorher fiel sie still weg. Behoben: Zeiten werden beim Lesen und Schreiben ganze Millisekunden, und eine Zeile, die diese Fassung selbst nicht lesen könnte, kommt nicht in die Datei, sondern ins Protokoll.
