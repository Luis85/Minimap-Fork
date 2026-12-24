# 63: Zertifikat von Remote Control: Ein fremder Wechsel fällt auf

**What to build:** Remote Control startet nicht still mit einem Zertifikat, das der Besitzer nicht kennt.

**Type:** task

**Blocked by:** 59

**Status:** needs-info — der Entwurf hat die zweite Prüfung nicht bestanden

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 11 · Entscheidungen 84, 149, 169, 188

**Anforderungen:** A11, A23

Zertifikat und Schlüssel bleiben unter `~/.minimap-remote/`; wer dort schreiben kann, kann heute den Schlüssel des Servers bestimmen (`src/main/adapters/remote-control/identity.ts`, Funktion `identity`). Entschieden mit E188; Abwägung: [Erhebung](../../architecture/research/einordnung/f-http.md), Teil 15.

**Baut auf:** Pull Request #358 (Remote Control), seit dem 24. Dezember in `main`

**Zweite Prüfung nicht bestanden (24. Dezember 2026):** Fünf neue Befunde der Stufe P1, und zwei der ersten Prüfung sind nur zum Teil behoben (erster [Bericht](../../architecture/research/einordnung/j-pruefung-http-remote-control.md)). Die Kriterien können sich noch ändern; gebaut wird erst, wenn die Befunde geklärt und erneut geprüft sind oder der Nutzer das Gate überspringt.

## Abnahmekriterien

- [ ] Der Fingerabdruck des Zertifikats, mit dem Remote Control zuletzt lief, steht im Profil beim Bestand der Geräte.
  - Prüfung: standard · Test: Wert nach dem ersten Start · manual
- [ ] Weicht der Fingerabdruck beim Einschalten ab (ein hinterlegtes `cert.pem`, eine ersetzte `local.pem`), startet der Server nicht: Das Fenster nennt den Zustand als Wort, und erst die Bestätigung des Besitzers übernimmt das neue Zertifikat. Die Bestätigung steht im Journal der Erteilungen.
  - Prüfung: critical · Test mit einem ausgetauschten Zertifikat, mit und ohne Bestätigung · manual
- [ ] Erzeugt Minimap selbst ein neues Zertifikat (abgelaufen, neue Adresse), braucht es keine Bestätigung; das Journal nennt den Wechsel.
  - Prüfung: standard · Test mit abgelaufenem Zertifikat · manual

## Comments
