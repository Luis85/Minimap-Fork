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
