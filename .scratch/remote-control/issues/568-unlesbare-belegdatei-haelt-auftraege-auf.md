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
  - Beleg: test · `tests/unit/main/sessions/damaged-receipts.test.ts`, „hebt eine beschädigte Belegdatei … auf“ (kein JSON, leer, fremder Aufbau), und `chat-files.test.ts` für dieselben Bytes; auf `main` rot, hier grün · 39687a49f5
- [x] Ein Auftrag aus der Zeit davor beginnt nicht ein zweites Mal ohne Rückfrage.
  - Prüfung: critical · Unit-Test: derselbe Auftrag kommt nach dem Beiseitelegen noch einmal
  - Beleg: test · `damaged-receipts.test.ts`, „lässt einen Auftrag aus der Zeit davor nicht neu beginnen“, auch nach dem nächsten Start; `waiting-start.test.ts`, „fragt nach …“; `waiting-lost-receipt.test.ts` über den ganzen Ablauf (gesperrt, neuere Fassung, Altbestand beschädigt, Datei fehlt, Zeile fehlt, Auftrag aus einer alten Fassung): genau eine Übergabe, vorher zwei; auf `main` `wrong-request` und `declined`, hier `unclear` · 39687a49f5
- [x] Eine Datei aus einer neueren Fassung bleibt unverändert.
  - Prüfung: critical · Unit-Test
  - Beleg: test · `damaged-receipts.test.ts`, „lässt die Datei einer neueren Fassung, wie sie ist“; rot, sobald auch sie beiseitekäme · 39687a49f5
- [x] Der Nutzer sieht einmal einen Hinweis, auch am Handy.
  - Prüfung: standard · Komponententest je Oberfläche
  - Beleg: test · `NativeManagement.test.ts` (Fenster, mit Namen) und `phone/UpdateNews.test.ts` (Handy, als Zahl); „meldet es einmal“ in `damaged-receipts.test.ts`; auf `main` rot, hier grün · 39687a49f5

## Comments

- 2027-01-02, angelegt von der Inbox der Factories.
- 2027-01-02, gebaut. Weg: Nur beschädigter Inhalt kommt beiseite, als `<Chat>.receipts.<Prüfwert>.defekt` in `native-chats/`. Ein älterer Auftrag steht weiter im Verlauf; ohne Beleg heißt seine Wiederholung `unclear` statt `wrong-request`. Mit `wrong-request` galt eine wartende Nachricht vom Handy als abgelehnt und ging später unter neuer Kennung von selbst noch einmal los.
- 2027-01-02, Checks (Linux): Typen, `quality:change`, `quality:static` und alle 1879 Regeltests grün. `check:push` ganz grün. Betroffene Unit-Tests: 40595 grün, 88 rot; dieselben 88 auf `main` (79 Fälle, 9 davon laufen zusätzlich im Projekt `platform`; Git und Rechte dieser Maschine). Der Lauf war vor der Nacharbeit; danach `sessions`, `app-data` und `remote-control` mit 2551 grünen Tests.
- 2027-01-02, nicht geprüft: die CI (läuft erst mit dem Pull Request), macOS und Windows, E2E lokal, der laufende Ablauf von Hand.
- 2027-01-02, Nacharbeit nach der unabhängigen Durchsicht (kein P1, ein P2): Ist die Belegdatei beim Start gesperrt oder aus einer neueren Fassung oder der Altbestand beschädigt, heißt ein wiederholter älterer Auftrag jetzt auch `unclear`. Vorher ging er nach einer Minute von selbst unter neuer Kennung noch einmal hinaus. Dazu: Ein beschädigter Altbestand hält Anhänge nach dem Beiseitelegen nicht mehr auf (P3-1); scheitert nach dem Umbenennen nur die Bestätigung des Ordners, kommt der Hinweis trotzdem (P3-3); der Hinweis geht mit dem gelöschten Chat (P3-7).
- 2027-01-02, Grenzen: Ist nur der Altbestand beschädigt, scheitern Anhänge in Chats ohne eigene Belegdatei weiter; ein bestehender Test hält das fest. `chat-move.ts` löscht bei einem Umzug von vorn auch `.defekt`-Dateien; #30 ändert dieselbe Bedingung, darum folgt das mit remote-control/577 (P3-4). Agenten sehen bei `unclear` nur `unavailable` (P3-6). Endet Minimap, bevor jemand den Hinweis sieht, kommt er nicht wieder.
- 2027-01-02, zweite Nacharbeit nach der Prüfung des Delivery Managers (ein P2): Fehlte die Belegdatei ganz oder nur die Zeile, ging der Auftrag weiter zweimal hinaus, auch bei Aufträgen aus einer Fassung ohne Belege. Jetzt heißt derselbe Text ohne Beleg immer `unclear`. Der Vermerk am Chat (`receiptsMissing`) ist damit überflüssig und entfernt. Ausnahme ist ein Auftrag, in dessen Verlauf ausdrücklich nichts mitging: Derselbe ist bestätigt, einer mit neuem Anhang ein anderer. Zwei ältere Tests erwarten darum bewusst `unclear` statt `wrong-request`. Das Beiseitelegen steht im Protokoll. Unit-Tests der berührten Ordner und ihrer Aufrufer: 5983 grün, 1 rot, derselbe auf `main`.
