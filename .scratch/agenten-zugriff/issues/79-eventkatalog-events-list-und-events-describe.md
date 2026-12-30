# 79: Eventkatalog mit `events.list` und `events.describe`

**What to build:** Ein Agent findet jedes Ereignis geordnet nach Gruppe und Bereich und liest zu einem Namen Schema, Beispiel, Filterfelder und Verwendung.

**Type:** task

**Status:** ready-for-agent

Plan: [Eventkatalog](../specs/ereigniskatalog.md) · Entscheidungen K1 bis K3

**Anforderungen:** A1, A2, A3, A5

Vorbild sind `catalog.list` und `catalog.describe` (`src/shared/agent-api/operations/find-out-what-minimap-can-do.ts`). Quelle sind die Definitionen, aus denen `src/shared/extension-tools/catalog.ts` schon `list_events` und die Doku speist.

## Abnahmekriterien

- [ ] `events.list` nennt jedes Ereignis des Kerns, der laufenden Kern-Erweiterungen und der laufenden Nutzer-Erweiterungen genau einmal.
  - Prüfung: critical · Test gegen die Definitionen
- [ ] Jedes Ereignis des Kerns und der Kern-Erweiterungen hat eine Gruppe; fehlt sie, scheitert der Typ. Nutzer-Erweiterungen stehen in `extensions`.
  - Prüfung: critical · Typ-Test
- [ ] Die Reihenfolge ist fest: Gruppe, Bereich, Name. Gruppe, Bereich, Verwendung und Suchwort grenzen ein.
  - Prüfung: standard · Test
- [ ] `events.describe` liefert Schema, Beispiel, Filterfelder mit möglichen Werten und Besitzer; ein unbekannter Name antwortet `not-found`.
  - Prüfung: critical · Test: jedes Beispiel passt zu seinem Schema
- [ ] Die Verwendung stimmt mit dem überein, was `events.subscribe`, `chat.subscribe` und `autopilots.propose` annehmen.
  - Prüfung: critical · Test über alle Ereignisse
- [ ] Ein gesperrtes Ereignis steht im Katalog, und `events.subscribe` nimmt es weiterhin nicht an.
  - Prüfung: critical · Test
- [ ] Beide gehen über MCP und CLI. `docs/ereignisse.md` folgt derselben Gliederung und entsteht weiter aus den Definitionen.
  - Prüfung: standard · Test der Doku
- [ ] Die Antwort von `events.list` ohne Filter ist kürzer als die heutige von `autopilots.events`.
  - Prüfung: standard · Messung im Test

## Comments
