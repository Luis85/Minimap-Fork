# 135: Backlog und Pull Request nach dem Zielbild

**What to build:** Die Arbeitsstände und die vier Reiter eines Pull Requests benutzen die Bausteine des Design-Systems.

**Type:** task

**Blocked by:** 132

**Status:** ready-for-agent

Plan: [Informationsarchitektur](https://github.com/MichaelKayos/Minimap/blob/feature/remote-sitemap/.scratch/remote-control/specs/zielbild/informationsarchitektur.md), B1 und B2 · [Design-System](https://github.com/MichaelKayos/Minimap/blob/feature/remote-sitemap/.scratch/remote-control/specs/zielbild/design-system.md)

**Nutzen:** Man sieht zuerst, was einen braucht, und versteht den Stand eines Pull Requests ohne GitHub.

## Hinweise zum Bau

- Setzt auf 213 bis 215 auf: letzter Stand sofort, GitHub kommt nach, Filter bleiben. Nichts davon geht verloren.
- Die Bereiche „Planung“ und „Feature-Backlog“ gehören zu #387. Hier heißt der eine vorhandene Bereich „Arbeitsstände“, ohne leere Reiter für die anderen.

## Abnahmekriterien

- [ ] Liste, Filter, Übersicht, Änderungen, Prüfungen und Diskussion sehen aus wie in `#B1` und `#B2`.
  - Prüfung: review · Bilder · manual
- [ ] „Braucht dich“ steht zuerst, und die Zahl am Reiter meint genau diese Einträge.
  - Prüfung: standard · Komponententest
- [ ] Chat und Pull Request sind mit je einem Tipp verbunden, und „Zurück“ führt dorthin, woher man kam.
  - Prüfung: standard · Komponententest
- [ ] Was vorher ging, geht weiter: Die vorhandenen Komponenten- und E2E-Tests dieser Ansichten bestehen, geändert nur, wo das Zielbild es verlangt; jede geänderte Erwartung steht in den Comments.
  - Prüfung: critical · vorhandene Tests · manual
- [ ] Bei 390 und 320 px ist nichts Bedienbares abgeschnitten, auch auf Englisch; Ziele messen mindestens 44 px, Text hat mindestens 4,5 zu 1 Kontrast.
  - Prüfung: review · Bilder der Handyseite · manual
- [ ] Die ersetzten eigenen Stile und Bausteine dieser Ansichten sind gelöscht.
  - Prüfung: review · Durchsicht

## Comments

- 26.12.2026, Projektleitung: Aus dem Zielbild geschnitten, das der Nutzer am selben Tag angenommen hat (#386).
