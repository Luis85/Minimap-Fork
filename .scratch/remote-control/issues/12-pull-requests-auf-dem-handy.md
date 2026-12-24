---
stage: build
---

# 12: Pull Requests auf dem Handy

**What to build:** Das Handy zeigt alle offenen Pull Requests der offenen Projekte mit Beschreibung, Tickets, Prüfungen, Dateien und Diskussion.

**Type:** task

**Blocked by:** 03

**Status:** ready-for-agent

Plan: [Ausbau](../specs/ausbau.md) · Entscheidungen 5

**Anforderungen:** A2

## Hinweise zum Bau

- Entwurf: `prototype/ausbau/PrListe.vue`, `PrAnsicht.vue`, Daten in `modell.ts`.
- Naht: eine Fähigkeit in `src/shared/capabilities/`, wie `review-threads` in `src/main/ipc/routes/all.ts`; kein Import des Plugins im Kern.
- Es fehlen heute: Dauer der Prüfungen, Zeit und Ort der Kommentare, Zeit der letzten Änderung. GitHub-Diffs sind kein Git-Diff, sondern `Dateiname` und `patch`.

## Abnahmekriterien

- [ ] Die Liste zeigt Stufe, Entwurf, CI und Blocker als Wort und lädt nichts aus dem Netz.
  - Prüfung: standard · Test ohne Netz · studio
- [ ] Details laden erst beim Öffnen: Beschreibung, Tickets mit Stand, Prüfungen mit Dauer, Dateien mit Diff, Diskussion.
  - Prüfung: standard · Test und Bild bei 390 px · studio
- [ ] Eine Datei ohne Diff (Bild, zu groß) steht als solche da und verdeckt die übrigen Details nicht.
  - Prüfung: standard · Test, der heute rot ist · manual
- [ ] Offline oder ohne Anmeldung bei GitHub steht der Grund als Wort; Lokales bleibt sichtbar.
  - Prüfung: standard · Test je Grund · manual
- [ ] Ist die Erweiterung Pull Requests aus oder entfernt, gibt es den Bereich nicht.
  - Prüfung: standard · Test und Probe „Entfernen“ · manual
- [ ] Das Handy kann an einem Pull Request nichts ändern.
  - Prüfung: critical · Test: keine schreibende Route · manual

## Comments

- Gebaut in Welle 5 (b3f430272, acac711c2, 1e64f4124, 1f234d97e, 0074c42f4, 0885f8afe, 6d37246f0, 95be404d3), Prüfung am Ende. Offen: Probe „Entfernen“ für pull-requests aus der CI (lokal ohne Ergebnis abgebrochen).
