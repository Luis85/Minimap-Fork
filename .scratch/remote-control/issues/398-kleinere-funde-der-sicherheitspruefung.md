# 398: Kleinere Funde der Sicherheitsprüfung zu 368

**What to build:** Ein Gerät sieht nur, was seine Projekte und Rechte jetzt erlauben, und die Geräteliste nennt jede gemerkte Erlaubnis.

**Type:** bug

**Status:** needs-triage

Verwandt: 368 (Erlaubnisse am Server), 369 (ein Weg für App und Server), 370 (Dateien mit Zugangsdaten)

## Befund

Gemeldet von der Nachprüfung der Cloud auf `ecb54f3015`; von der Umsetzung noch nicht nachgestellt. Nach dem Merge von #372, vor 0.1.0.

## Abnahmekriterien

- [ ] Berichte aus einem geschlossenen Ordner sind für kein Gerät sichtbar (`pages.ts`). Dieser Punkt zuerst, er zeigt Inhalte.
  - Prüfung: critical · Test mit geschlossenem Ordner, für App und Server · standard
- [ ] Erlaubnisse aus der Zeit vor 368, die kein Gerät nennen, stehen einmal in der Geräteliste und lassen sich dort zurücknehmen.
  - Prüfung: standard · Test · standard
- [ ] Bestätigt ein zweites Gerät „Alles erlauben“, steht die Erlaubnis auch bei ihm.
  - Prüfung: critical · Test mit zwei Geräten und Entzug bei jedem · standard
- [ ] Nach einem Entzug gibt Minimap kein schon fertiges Ergebnis der Sessionliste mehr heraus, heute rund 3 s lang.
  - Prüfung: critical · Test mit Entzug direkt nach dem Lesen · standard

## Comments

- 29.12.2026, Umsetzung: Auf Wunsch der Projektleitung angelegt.
- 29.12.2026, Projektleitung: Zwei Funde aus der Nachprüfung der Cloud (`ecb54f3015` bis `811857b4c6`), beide P3:
  - `src/main/agent-api/device-terminal-client.ts:14`: Beim Entzug mitten im Senden meldet das Tor `access-revoked`, nur `no-access` wird zu `forbidden`. Das Handy bekommt `gone` statt des richtigen Grundes.
  - Fällt der Entzug zwischen Einfügen und Enter, bleibt der Text im Terminal stehen. Vertretbar; ein Satz dazu genügt.
- 29.12.2026, Projektleitung: Zwei weitere P3 der Cloud aus der Nachprüfung zu 369 (`888e2f6b2e`):
  - `src/main/ipc/routes/native.ts:67`: Beim abgelehnten Start den Autostart der Freigabe auslassen.
  - `src/main/sessions/sessions.ts:346`: CLI-Sessions in einem Ordner, den nur ein Client-Token öffnete, stehen in keiner Liste am Handy. Dort soll `chosenEnvironments` zählen, sonst kann ein Client eine Session vor dem Handy verbergen.
- 29.12.2026, Projektleitung: Drei P3 der Cloud zu 374 und 379 (`4820cc7763`):
  - `use-recent.ts:26-48`: Meldet der Rechner „gibt es nicht“, bleibt der Eintrag liegen und erscheint beim nächsten Öffnen kurz wieder.
  - `PageList.vue`: „Berichte erlauben“ ist nur ohne Verbindung gesperrt, nicht bis zur neuen Antwort.
  - `OpenPage.vue` und Berichtsliste: Scheitert das Neuladen, steht der alte Stand ohne Hinweis da.
- 29.12.2026, Projektleitung: Aus der Prüfung der Cloud zu 373 hierher verschoben: Hat ein Pull Request mehr als 3000 Dateien, steht heute „nicht verfügbar“ da. Das klingt nach einer Störung; stattdessen den wahren Grund nennen.
