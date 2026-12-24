# 57: Durchstich und Rezept: `curl` gegen `minimap serve --http`

**What to build:** Eine Journey ruft über HTTP eine Operation und einen Strom gegen einen Kern ohne Fenster, und ein Rezept zeigt den Weg für Skripte.

**Type:** task

**Blocked by:** 56, 34, 35

**Status:** needs-info — wartet auf die zweite Prüfung des Entwurfs

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 11 · Entscheidungen 150

**Anforderungen:** A3, A4

**Wartet auf die zweite Prüfung des Entwurfs:** erster [Bericht](../../architecture/research/einordnung/j-pruefung-http-remote-control.md), Befunde P1-1 bis P1-7. Die Kriterien dieses Tickets werden nach der Überarbeitung des Entwurfs berichtigt.

## Abnahmekriterien

- [ ] Die Journey startet `minimap serve --http --folder` gegen ein eigenes Profil, legt ein Client-Token an, ruft `core.status` und liest drei Rahmen eines Stroms.
  - Prüfung: standard · E2E unter Linux; nach `docs/howto/e2e-journey.md` · manual
- [ ] Ein Rezept unter `docs/howto/` zeigt Aufruf, Katalog und Strom mit `curl`, mit `127.0.0.1` in jedem Beispiel.
  - Prüfung: standard · Dokument im Diff · manual
- [ ] `docs/architecture.md` und der Abschnitt „Ziel“ des Plans führen HTTP danach als Gesicht.
  - Prüfung: review · Zeilen im Diff · manual

## Comments
