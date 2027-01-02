---
stage: verify
---

# 568: Eine unlesbare Belegdatei hält Aufträge mit Anhang dauerhaft auf

**What to build:** Ist die Belegdatei eines Chats beschädigt, gehen Aufträge mit Anhang wieder, und der Nutzer erfährt, was geschehen ist.

**Type:** bug

**Status:** claimed

## Befund

`chat-command-receipts.ts:126`: Ist die Datei unlesbar, scheitern in diesem Chat Aufträge mit Anhang dauerhaft und ohne Hinweis. Gefunden in der Prüfung des Hauptprojekts #472, Schwere P3. Vorschlag: beiseitelegen und neu beginnen, wie bei den anderen Dateien der App (`docs/breaking-changes.md`).

Die Belege verhindern, dass ein wiederholter Auftrag zweimal beginnt. Nach dem Beiseitelegen fehlt dieser Schutz für alte Aufträge; das muss der Weg berücksichtigen.

## Abnahmekriterien

- [x] Eine beschädigte Datei wird unter einem anderen Namen aufgehoben, nie gelöscht, und danach gehen Aufträge mit Anhang wieder.
  - Prüfung: critical · Unit-Test
  - Beleg: test · `tests/unit/main/sessions/damaged-receipts.test.ts`, „hebt eine beschädigte Belegdatei … auf“ (kein JSON, leer, fremder Aufbau), und `chat-files.test.ts` für dieselben Bytes; auf `main` rot, hier grün · ed232ee5bb
- [x] Ein Auftrag aus der Zeit davor beginnt nicht ein zweites Mal ohne Rückfrage.
  - Prüfung: critical · Unit-Test: derselbe Auftrag kommt nach dem Beiseitelegen noch einmal
  - Beleg: test · `damaged-receipts.test.ts`, „lässt einen Auftrag aus der Zeit davor nicht neu beginnen“, auch nach dem nächsten Start; `waiting-start.test.ts`, „fragt nach …“; auf `main` `wrong-request` und `declined`, hier `unclear` · ed232ee5bb
- [x] Eine Datei aus einer neueren Fassung bleibt unverändert.
  - Prüfung: critical · Unit-Test
  - Beleg: test · `damaged-receipts.test.ts`, „lässt die Datei einer neueren Fassung, wie sie ist“; rot, sobald auch sie beiseitekäme · ed232ee5bb
- [x] Der Nutzer sieht einmal einen Hinweis, auch am Handy.
  - Prüfung: standard · Komponententest je Oberfläche
  - Beleg: test · `NativeManagement.test.ts` (Fenster, mit Namen) und `phone/UpdateNews.test.ts` (Handy, als Zahl); „meldet es einmal“ in `damaged-receipts.test.ts`; auf `main` rot, hier grün · ed232ee5bb

## Comments

- 2027-01-02, angelegt von der Inbox der Factories.
- 2027-01-02, gebaut. Weg: Nur beschädigter Inhalt kommt beiseite, als `<Chat>.receipts.<Prüfwert>.defekt` in `native-chats/`. Diese Datei ist zugleich der Vermerk. Ein älterer Auftrag steht weiter im Verlauf; ohne Beleg heißt seine Wiederholung `unclear` statt `wrong-request`. Mit `wrong-request` galt eine wartende Nachricht vom Handy als abgelehnt und ging später unter neuer Kennung von selbst noch einmal los.
- 2027-01-02, Checks (Linux): Typen, `quality:change`, `quality:static` und alle 1879 Regeltests grün. `check:push` grün bis auf oxlint über alle Dateien, das am Speicher der Maschine abbricht; allein lief es vor dem letzten Merge von `main` grün, seitdem über die geänderten Dateien ohne Befund. Betroffene Unit-Tests: 40595 grün, 88 rot; die 22 roten Dateien einzeln auf `main` mit denselben 79 roten Fällen (Git und Rechte dieser Maschine).
- 2027-01-02, nicht geprüft: die CI (läuft erst mit dem Pull Request), macOS und Windows, E2E lokal, der laufende Ablauf von Hand.
- 2027-01-02, Grenzen: Ist die ältere gemeinsame Datei `native-command-receipts.json` beschädigt, scheitern Anhänge in Chats ohne eigene Belegdatei weiter; ein bestehender Test hält das fest. Ist die Belegdatei beim Start nur gesperrt, heißt ein wiederholter älterer Auftrag wie bisher `wrong-request`. Endet Minimap, bevor jemand den Hinweis sieht, kommt er nicht wieder.
