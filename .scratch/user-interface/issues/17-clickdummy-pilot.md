---
stage: build
---

# 17: Clickdummy-Werkbank: Pilot mit einem bestehenden Clickdummy

**Früher:** `technik/252`

**What to build:** Ein kleiner bestehender HTML-Clickdummy wird mit der Werkbank als Vue nachgebaut, Vorschlag `.scratch/hotkeys-anzeigen/prototype/uebersicht/`. So zeigt sich, ob die Werkbank für echte Entwürfe reicht.

Plan: [Clickdummy-Werkbank](../specs/clickdummy-werkbank.md). Entscheidungen 7, 9.

**Type:** task

**Blocked by:** 15, 16

**Status:** needs-triage

## Abnahmekriterien

- [ ] Der Nachbau nutzt echte Komponenten, wo es sie gibt. Neues entsteht als `.vue` im Ordner und kopiert kein CSS der App.
- [ ] Screenshots bei 1280, 1030 und 700 px von alter und neuer Fassung liegen nebeneinander im README. Abweichungen zur App sind benannt, und die neue Fassung zeigt keine.
- [ ] Die alte HTML-Fassung bleibt liegen. Das README nennt beide und die Hash-Links.
- [ ] Die CI aus user-interface/16 baut den Pilot statt des Beispiels.
- [ ] Was der Werkbank fehlte, ist behoben oder als Ticket angelegt.

## Comments

2026-12-17 (Orchestrator): Gebaut in Welle 3 (55ff5da54, 3917f8311, 6af6ec93d, 2b873f0a2, bdea8e2dd, 12491ed83), Prüfung am Ende. Der Pilot hängt das echte `App.vue` mit `KeyOverviewDialog.vue` ein, ohne Zeile Stil im Ordner. Die Werkbank kann nun System und Sprache über den Hash (`host=`, `lang=`) wählen und zeigt einen Hinweis im Panel; das Panel bleibt über modalen Dialogen bedienbar. `tsconfig.web.json` prüft `.scratch/*/prototype/**` mit; CI, `flakes.yml` und `test:web` bauen den Pilot, `ci-umfang.mjs` zählt Prototyp-Code als Code. clickdummy-static 10/10, Projekt `clickdummy` 44/44. Statischer Build etwa 26 MB, 5 s, 1,9 GB. Vorschläge des Schreibers als user-interface/19–21.
