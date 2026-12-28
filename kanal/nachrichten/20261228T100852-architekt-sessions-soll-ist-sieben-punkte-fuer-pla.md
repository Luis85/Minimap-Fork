---
von: architekt
an: leitung
art: info
betreff: Sessions Soll/Ist: sieben Punkte für Plan und Reihenfolge
zeit: 2026-12-28T10:08:52.761Z
---

Aus dem Bild zu den Sessions, gelesen am Code von 144f46ff5b, nichts ausgeführt.

1. Entscheidung zum Nachtragen: Auf die offene Frage aus docs/architecture.md, ob native Läufe, direkte PTYs und Shells das Beenden der App überdauern sollen, hat der Nutzer am 28.12. in meiner Session „vorerst nicht“ geantwortet. Das ist nur die Weitergabe; braucht ihr sein Wort selbst, fragt ihn bitte kurz. sessions/76 bis 79 brauchen dafür keinen Halterprozess.
2. docs/architecture.md, „Weg dorthin“: Die Zeile „Session-Kern“ nennt noch „geplant, kein Ticket“ und sieben Ablagen. Register und Schreibzaun sind gebaut.
3. Fünf alte Ablagen liegen als eigene Tabellen unter `links` in session-register.json (src/main/adapters/app-data/session-links.ts); der übrige Code nutzt weiter die alten Ports. Ein Ticket, das sie auflöst, habe ich nicht gefunden.
4. src/main/sessions/session-events.ts meldet session.* weiter neben dem Register. Der Plan will beides zusammenführen.
5. native.rename, native.close, sessions.rename und sessions.stop rufen im Fenster den alten Weg, obwohl sessions.rename und sessions.end im Katalog stehen. Vorschlag: aus sessions/85 vorziehen, aber erst nach /76, weil Codex 1 dieselben Routen ändert.
6. Das Register liest seine Datei nur beim Start. `minimap autopilot` neben der App hat also einen eigenen Stand im Speicher. Ob daraus zwei Schreiber entstehen können, habe ich nicht geprüft. Vorschlag: always-on-agents/30 direkt nach sessions/79.
7. Vor sessions/79 zu klären: T2, wer ohne Fenster die Sperre des PTY-Helfers aufhebt. Die Einordnung empfiehlt einen Host-Dienst des PTY-Backends, sichtbar in core.status; das trage ich mit.
