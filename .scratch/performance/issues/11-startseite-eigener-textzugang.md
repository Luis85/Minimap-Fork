# 11: Die Startseite bekommt einen eigenen Zugang zu ihren Texten

**What to build:** Vor dem ersten Bild lädt Minimap nur die Texte der Startseite. Alle übrigen Texte kommen mit der ersten nachgeladenen Ansicht, ohne dass jemand darauf warten oder etwas anstoßen muss.

**Type:** task

**Blocked by:** 10

**Status:** needs-triage

Plan: [Einstieg der Oberfläche verkleinern](../specs/einstieg-verkleinern.md) · Entscheidungen 1, 4, 5, 6

**Anforderungen:** A1, A2, A5, A6, A7, A8

## Entwurf

- Neu: `src/shared/i18n/start.ts` und `src/renderer/src/composables/use-start-i18n.ts`, wie im Plan unter „Zwei Zugänge zu den Texten“.
- Die Dateien, die der Einstieg statisch lädt, wechseln den Import; im Probelauf waren es 22. `GitRequirement.vue` gehört dazu, obwohl es nachlädt: Die Startseite zeigt es.
- `StartMessages` ist ein Ausschnitt von `Messages`, damit kein Text doppelt steht.
- Zone `renderer-language` in `.fallowrc.jsonc` um das neue Modul erweitern.
- Nachtrag in ADR 0005, dazu `docs/architecture.md` (Tabelle der reinen Module, „Text der Oberfläche“).
- `scripts/measure/measure-start.mjs` bricht unter Windows ab, wenn das Profil nach dem Beenden noch gesperrt ist (`EPERM`). Für die Messung hier beheben.

## Abnahmekriterien

- [ ] `eagerBytes` ist nach `npm run build` höchstens 425.000
  - Prüfung: standard · `out/renderer/.vite/entry-report-index.json` · manual
- [ ] Code im Einstieg, der einen Text außerhalb der Startseite liest, scheitert an der Typprüfung
  - Prüfung: standard · Zugriff probeweise eingebaut · manual
- [ ] Ein Sprachwechsel stellt Startseite, Umgebung, offene Dialoge und Menüs in beide Richtungen um
  - Prüfung: critical · bestehende Journey zur Sprache, ergänzt um den Wechsel in einer offenen Umgebung · tests/e2e/
- [ ] Startseite, Umgebung, Suche, Übersicht der Kürzel, Whiteboard und Fehlermeldungen beim Start zeigen in beiden Sprachen alle Texte
  - Prüfung: critical · `npm run live`, Bildschirmfotos und Konsole ohne Fehler · manual
- [ ] Das erste Bild kommt auf einem ruhigen Rechner im Median von zehn Paaren höchstens 5 % später als vorher
  - Prüfung: critical · `node scripts/measure/measure-start.mjs`, Last des Rechners notiert · manual
- [ ] Die Handyseite baut und zeigt ihre Texte in beiden Sprachen
  - Prüfung: standard · `npm run build:phone` und ihre Tests · manual

## Comments
