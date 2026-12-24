---
stage: build
---

# 09: Leseansicht auf dem Handy

**What to build:** Eine Session, in die das Handy nicht schreiben kann, zeigt ihren vollen Verlauf, die offene Frage und unten den Grund.

**Type:** task

**Blocked by:** 05, 06, 08

**Status:** ready-for-agent

Plan: [Ausbau](../specs/ausbau.md) · Entscheidungen 2

**Anforderungen:** A4

## Hinweise zum Bau

- Entwurf: `prototype/ausbau/SessionAnsicht.vue`.
- Heute liefert `remote-terminal.ts` nur `recentMessages`, und zwar auch dann, wenn `current()` nein sagt. Verlauf über `historyInEnvironment` (`src/main/sessions/session-history.ts`), mit eigener Grenze.

## Abnahmekriterien

- [ ] Der Verlauf enthält Nachrichten mit Markdown und aufklappbare Werkzeuge, nicht nur die letzten Nachrichten.
  - Prüfung: standard · Test der Route und Bild bei 390 px · studio
- [ ] Es gibt kein gesperrtes Eingabefeld; unten stehen „Nur lesen“ und der Ort.
  - Prüfung: standard · Komponententest · studio
- [ ] Ein sehr langer Verlauf bleibt in fester Größe; Älteres lässt sich nachladen.
  - Prüfung: standard · Test mit großem Transkript · manual
- [ ] Nach Entzug des Zugangs liefert die Route keinen Verlauf mehr.
  - Prüfung: critical · Test der Route · manual

## Comments

- Gebaut in Welle 4 (6c1846cb2, 28bf14ed2, d974fc78c, d61453f8f), Prüfung am Ende. Grenze: Native Chats geschlossener Projekte zeigen Nachrichten und Wartegrund, keine Werkzeuge.
