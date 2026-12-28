---
stage: verify
---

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
- [x] „Braucht dich“ steht zuerst, und die Zahl am Reiter meint genau diese Einträge.
  - Prüfung: standard · Komponententest
- [x] Chat und Pull Request sind mit je einem Tipp verbunden, und „Zurück“ führt dorthin, woher man kam.
  - Prüfung: standard · Komponententest
- [ ] Was vorher ging, geht weiter: Die vorhandenen Komponenten- und E2E-Tests dieser Ansichten bestehen, geändert nur, wo das Zielbild es verlangt; jede geänderte Erwartung steht in den Comments.
  - Prüfung: critical · vorhandene Tests · manual
- [ ] Bei 390 und 320 px ist nichts Bedienbares abgeschnitten, auch auf Englisch; Ziele messen mindestens 44 px, Text hat mindestens 4,5 zu 1 Kontrast.
  - Prüfung: review · Bilder der Handyseite · manual
- [x] Die ersetzten eigenen Stile und Bausteine dieser Ansichten sind gelöscht.
  - Prüfung: review · Durchsicht

## Comments

- 26.12.2026, Projektleitung: Aus dem Zielbild geschnitten, das der Nutzer am selben Tag angenommen hat (#386).
- 27.12.2026, Umsetzung: **Örtlich gebaut, noch nicht gepusht.** Kriterien hake ich erst nach grüner CI an.
  - **Gebaut:** Liste, Filter und die vier Reiter nutzen die Bausteine aus 133 (`RowButton`, `GroupTitle`, `StateWord`, `ViewEmpty`, Knöpfe aus Nuxt UI). Eigene Stile in `components/pulls/` sind weg, ebenso `SyncButton.vue` und `TicketProgress.vue`. Was in `phone.css` bleibt, brauchen noch Ansichten aus 136 und 137.
  - **Neu gegenüber vorher:** Oben steht das Projekt, darunter „Backlog“. „Neue Idee“ steht als Wort da. „Abgleichen“ steht neben dem Alter des Abgleichs. Blockiert ihn etwas, steht das in der Übersicht. Ist ein Projekt gefiltert, nennt der Kopf, wie viele in anderen auf dich warten.
  - **Geprüft:** 560 Komponententests der Handyseite, ESLint, statische Prüfung, Bau. Im Browser mit Beispieldaten bei 390 und 320 px, Deutsch und Englisch: Ziele ab 44 px, nichts Bedienbares abgeschnitten. Kontrast dunkel, Deutsch, 390 px: Text ab 6,71 zu 1, im Diff ab 5,08 zu 1.
  - **Abweichungen vom Zielbild:** Rote Prüfungen führen zu den Prüfungen und erst dort in den Chat. Tickets öffnen sich nicht, dafür gibt es noch keine Ansicht (#387). „PR abzweigen“, „Abschließen“ und Gruppen aus mehreren Pull Requests fehlen; sie gehören zu #385 und #387.
  - **Geänderte Testerwartungen:** Titel der Liste ist das Projekt statt „Backlog“; die Beschreibung steht vor den Tickets; die Zeile beginnt mit dem Titel statt mit Projekt und Nummer; der Fortschritt steht als Wort statt als Balken; zwischen Ergebnis und Dauer einer Prüfung steht kein Punkt mehr. Sonst nur Selektoren (`data-slot` statt Klassen).
  - **Neue Tests:** Die Zahl am Reiter und „Braucht dich“ meinen dieselben Einträge; Chat und Pull Request führen hin und zurück.
  - **Offen:** Typen der umgestellten Komponenten (örtlich zu wenig Speicher), E2E, helles Farbschema, iPhone.
- 27.12.2026, Umsetzung: Am Code von `81b2c7b844` geprüft (CI grün): Kriterien 2, 3 belegt. Offen: 6: Reste in `phone.css`. 4: E2E. 5: nur dunkel und deutsch gemessen. 1: Bilder.
- 28.12.2026, Umsetzung: `phone.css` durchgesehen: Jede Regel dort wird noch gebraucht, alte Stile sind keine mehr übrig (6). Kriterien nach grüner CI.
- 28.12.2026, Umsetzung: Restpaket grün auf `5e255caf2c` (Lauf 52286597472) und in der App. Abgehakt: Kriterium 6. Der Rest braucht das iPhone oder VoiceOver.
