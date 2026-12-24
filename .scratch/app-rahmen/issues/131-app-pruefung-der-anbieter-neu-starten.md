# 131: App: Prüfung der Anbieter neu starten

**What to build:** `app.recheckProviders` und `app.recheckClaude` werden eine Operation des Katalogs, die die Prüfung der Anbieter neu startet; Einordnung und Stufe nennt die Entscheidung zu Frage A1.

**Type:** task

**Blocked by:** 126, agenten-zugriff/54, workflow-board/68

**Status:** needs-info — Entscheidung zu Frage A1 fehlt: Ist das erneute Prüfen der Anbieter lesend ab `see` (wie `accounts.check`) oder schreibend mit `control`?

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 9 · Entscheidungen 76, 97, 107, 119

**Anforderungen:** A2, A4, A11

Einträge (2): `app.recheckClaude`, `app.recheckProviders`. Einordnung je Eintrag: [Tabelle](../../architecture/research/einordnung/c-app-fenster-layout.md), Frage A1. Die Operation gehört fachlich zum Bereich Anbieter. E130 nennt die Frage nicht.

## Abnahmekriterien

- [ ] Eine Operation startet die Prüfung aller Anbieter neu, und `app.recheckClaude` fällt darauf. Die Routen des Fensters rufen denselben Handler durch das Tor; die CLI liefert gegen einen Kern ohne Fenster dasselbe Ergebnis.
  - Prüfung: standard · Test: ein Handler, Fenster und CLI, gleiche Antwort · manual
- [ ] Die Operation ändert keine gespeicherten Daten; das Ergebnis der Prüfung kommt über die Ströme des Status aus 126.
  - Prüfung: standard · Test: Profil vor und nach dem Aufruf gleich; Element im Strom · manual
- [ ] Ein Aufrufer unter der Stufe aus der Entscheidung wird mit einem geschlossenen Grund abgewiesen.
  - Prüfung: critical · Test je Art von Aufrufer und Stufe · manual

## Comments
