# 24: Ausfall einer Ansicht: „nicht verfügbar“

**What to build:** Fällt eine Ansicht aus, zeigt ihre Region „nicht verfügbar“ mit dem Grund als Wort und „Erneut versuchen“, oder die eingebaute Ansicht, wenn ein Ersatz ausfiel.

**Type:** task

**Blocked by:** 22

**Status:** ready-for-agent

Plan: [App-Rahmen als reine Hülle](../specs/app-rahmen-als-huelle.md) · Stufe 1 · Entscheidungen 15, 23, 61

**Anforderungen:** A18, A21

Kein Clickdummy (Entscheidung 61): Aussehen wie das heutige unbekannte Feld (`unresolved` in `frame/layout.ts`).

## Abnahmekriterien

- [ ] Die Gründe sind eine geschlossene Menge: Der Lader scheitert, die Ansicht wirft beim Zeichnen, die Erweiterung ist fehlgeschlagen oder abgeschaltet, abgesicherter Start.
  - Prüfung: standard · Typ mit genau diesen Gründen; Test je Grund · test
- [ ] Die Region zeigt „nicht verfügbar“ mit dem Grund als Wort und einem Knopf „Erneut versuchen“, in beiden Sprachen, mit `role` für die Ansage; der Rest des Fensters bleibt bedienbar.
  - Prüfung: standard · Komponententest je Sprache; `npm run live` für das Bild · test
- [ ] „Erneut versuchen“ lädt die Ansicht neu, ohne Neustart der App.
  - Prüfung: standard · Komponententest: zweiter Versuch gelingt · test
- [ ] Die Liste der Erweiterungen nennt den Grund der betroffenen Erweiterung.
  - Prüfung: standard · Komponententest der Zeile · test
- [ ] Gegenüber `main` ist keine `expect(`-Zeile in bestehenden Tests entfernt oder geändert, in Unit-Tests und E2E; erlaubt sind Importpfade und Mocks der Listen.
  - Prüfung: standard · `git diff main -- tests` zeigt keine entfernte oder geänderte `expect(`-Zeile · manual

## Comments

- 2026-12-24, geschnitten mit `slice-tickets` aus dem Plan „App-Rahmen als reine Hülle“.
