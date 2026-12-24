# 93: `CoreContext.core` entfernen: Die Erlaubnisliste fällt, eine Grenze hält die Haupt-Teile

**What to build:** Kein Haupt-Teil einer Kern-Erweiterung bekommt mehr `core`. Die Erlaubnisliste und ihr Regeltest fallen; an ihre Stelle tritt die Grenze, die einem Haupt-Teil jeden Import aus `src/main` außer Plugin-API, Ports und eigenen Ordnern verbietet.

**Type:** task

**Blocked by:** 63, 57, 65, 66, 67, 68, 70, 71, 72, 73, 58, 76, 77, 78, 79, 80, 81, 82, 83, 84, 85, 88, 89, 90, 91, 92

**Status:** needs-info — wartet auf die zweite Prüfung des Entwurfs

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 10 · Entscheidungen 86, 137, 140, 162, 183

**Anforderungen:** A10

Einträge, die mit der Liste fallen (7 von 122 in `tests/lint/core-glieder-erlaubt.ts`): `system-monitor`: `ports.processMetrics`, `ports.systemProcesses`; `design-studio`: `ports.captureStore`; `inbox`: `ports.inboxHost`, `ports.inboxJournal`; `pull-requests`: `ports.pullRequestGit`, `ports.prPersonalGit`. Ziel je Eintrag: [Tabelle der Einordnung](../../architecture/research/einordnung/e-host-dienste.md). Sie bleiben eigene Ports; die Lint-Regel zählt sie heute als Glieder `ports.<name>` von `core` (`tests/lint/core-glieder.test.ts:44-48`), deshalb fallen sie erst hier. Gemeint ist die Liste `tests/lint/core-glieder-erlaubt.ts`; Pull Request #357 führt eine eigene „Erlaubnisliste“ der Importe des Rahmens (seine Tickets 17 und 63), die dieses Ticket nicht berührt. Kommt mit Pull Request #333 das Glied `machine` von `pull-requests` dazu, braucht es vor diesem Ticket ein Ziel.

**Wartet auf die zweite Prüfung des Entwurfs:** erster [Bericht](../../architecture/research/einordnung/k-pruefung-host-dienste.md), Befunde 1 bis 14. Die Kriterien folgen dem überarbeiteten Entwurf; gebaut wird erst nach der zweiten Prüfung.

## Abnahmekriterien

- [ ] `CoreContext.core`, `coreFields` und die `Core`-Schnittstellen der Erweiterungen sind entfernt.
  - Prüfung: standard · Typecheck; Suche nach `coreFields` ohne Treffer · manual
- [ ] Die sieben eigenen Ports aus dem Hinweis und die Ports aus 72, 73, 66 und 68 nennt jede Erweiterung unter `ports` in ihren Daten; ihr Haupt-Teil bekommt sie als `context.ports`, nicht unter `core`. Eine Regel vergleicht die Namen unter `ports` mit den Adaptern in `pluginPorts`: Ein Port ohne Adapter scheitert, ein Adapter ohne Nennung auch.
  - Prüfung: standard · Typtest; Regeltest mit gutem und schlechtem Fall · manual
- [ ] `tests/lint/core-glieder.test.ts` und `tests/lint/core-glieder-erlaubt.ts` sind entfernt. Die Ausnahmeliste aus 64 ist leer, und die Grenze steht in `.fallowrc.main.jsonc`.
  - Prüfung: standard · `npm run check:push -- --voll` ohne Befund an der Grenze · manual
- [ ] Ein Haupt-Teil nimmt außer seinem Kontext kein Argument aus dem Zusammenbau.
  - Prüfung: standard · Typtest der Signatur · manual
- [ ] `docs/architecture.md` nennt die Grenze in der Tabelle der Prüfer; der Plan führt den Zielwert von A10 als erreicht.
  - Prüfung: standard · Dokumente im Diff · manual
- [ ] Die Probe „Entfernen“ läuft für jede Kern-Erweiterung.
  - Prüfung: standard · `npm run probe:remove -- <id>` je Kennung aus `--list` · manual
- [ ] Das Verhalten im Fenster ist unverändert.
  - Prüfung: standard · `node tests/e2e/run.mjs --affected` · manual

## Comments
