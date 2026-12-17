---
stage: build
---
# 03: Erweiterungs-Host im Kern mit leerer Liste

**What to build:** Baut die Typen `definePlugin`, `defineMainPlugin`, `defineRendererPlugin` und den Host in Haupt und Renderer, der Vertrag, Routen, Seiten, Reiter, Befehle, Einstellungen und Texte aus der Liste der Kern-Erweiterungen ableitet; die Liste ist noch leer. Form nach [Spike 02](../research/spike-02.md): drei Listen (`corePlugins` in `src/shared/plugins/`, `mainPlugins` in `src/main/ipc/plugins/`, `rendererPlugins` in `src/renderer/src/plugins/`), die Haupt- und Renderer-Teile mit `satisfies` gegen die gemeinsame Liste.

**Type:** task

**Blocked by:** 02

**Status:** ready-for-agent

Plan: [spec.md](../spec.md), [Architektur](../specs/architektur.md).

## Abnahmekriterien

- [ ] Mit leerer Liste verhält sich die App wie vorher; `npm run check` grün ohne geänderte Tests oder Regeln.
- [ ] Jede Erweiterung bekommt einen Kind-`Scope` im Haupt und einen Effekt-Bereich im Renderer; Abschalten gibt alles frei, was sie registriert hat (Unit-Test mit einer Probe-Erweiterung).
- [ ] Drei Listen in gleicher Reihenfolge; `mainPlugins` und `rendererPlugins` erfüllen `MainPartsOf<CorePlugins>` bzw. `RendererPartsOf<CorePlugins>` per `satisfies`: Fehlt ein Teil, scheitert die Übersetzung (Probe: `tsc` TS1360). Haupt- und Renderer-Teile importieren sich nicht gegenseitig.
- [ ] Haupt-Teile liegen unter `src/main/ipc/plugins/` (nicht `src/main/plugins/`), melden Routen mit `routes(router, parts)` und liefern je Bereich ein `Disposable`; `routeAll` ruft sie auf, `tests/unit/main/ipc/routes/coverage.test.ts` bleibt unverändert grün. `Parts` nennt, was der Teil braucht, und `routeAll` prüft es beim Übersetzen.
- [ ] Neue fallow-Zone `renderer-plugins`: darf `components`, `composables`, `stores`, `app`, `renderer` und `shared` importieren, wird nur aus `components/frame` importiert; `npx fallow` ohne neue Grenzverletzung. Symbole der Befehle liegen im shared-Teil, `SearchIcon` zieht nach `src/shared`; Renderer-Teile typisieren Komponenten als `object`, das ESLint-Verbot für `vue` in reinen Modulen bleibt.
- [ ] Kern-Erweiterungen behalten Bereiche, Kanäle, Befehls-IDs und gespeicherte Einstellungsschlüssel (`inbox.*`, `monitor.*`, `system-monitor`); `ext.<id>.*`, `<id>.<befehl>` und `<id>.<key>` gelten nur für Nutzer-Erweiterungen (Test mit Probe-Erweiterung; `docs/breaking-changes.md` nennt die Regel).
- [ ] Titel eines Befehls lesen nur den eigenen Katalog (`title: (m) => m.<id>.menu`), kein Typ-Zyklus über `Messages` (TS2456).
- [ ] Seiten tragen Angaben `filter` (Strg+F nimmt den Filter der Seite) und `hidden` (Seite erfährt, ob sie verdeckt ist) und sind entweder gleich geladen (`component`) oder lazy (`load`).
- [ ] Menü und Übersicht der Kürzel lesen die Folge der Schlüssel; ein Befehl einer Erweiterung nennt seinen Platz mit `before: '<Befehl des Kerns>'`, für Menü und für die Übersicht der Kürzel (`key-overview`). Eine unbekannte ID scheitert beim Start in `inMenuOrder`; ein Test fängt die Reihenfolge der Übersicht.
- [ ] Disjunktheit: Kern gegen Erweiterung prüft eine Typprüfung `Disjoint<Kern, Erweiterungen>` (heute überschreibt der Spread still); Erweiterung gegen Erweiterung prüft `merged` weiter zur Laufzeit (`plugin-duplicate:<art>:<name>`). Typtest mit absichtlicher Kollision.
- [ ] Ableitungen über die Vereinigung sind distributiv (`PagesOf` und jedes `keyof L[number][…]`); Test mit zwei Erweiterungen, die verschiedene Schlüssel tragen.
- [ ] Die Typprüfung dauert gegenüber vorher nicht messbar länger (Spike: 36,8 s gegen 36,7 s; Instanziierungen +0,5 %); ESLint lädt `contract` über `runnerImport`, daher kein Import mit Node oder Vue in `src/shared/plugins/`.
- [ ] Beiträge werden aus den Daten der Erweiterung gelesen, bevor ihr Code läuft; Code startet beim ersten Gebrauch (Q17).
- [ ] Befehle bekommen namensräumige IDs `<id>.<befehl>`, die für die CLI taugen (Q24); Einstellungsschlüssel `<id>.<key>`, Kollisionen scheitern an der Typprüfung.
- [ ] Texte: Kern-Erweiterungen ohne de oder en scheitern an der Typprüfung (Q19).
- [ ] `docs/architecture.md` beschreibt den Host; ein Rezept „Neue Kern-Erweiterung“ unter `docs/howto/`.

## Comments

2026-12-17 (Orchestrator): angepasst an Spike 02 ([spike-02.md](../research/spike-02.md), Abweichungen 1 bis 7, 9 bis 11) und an die Entscheidung des Nutzers (Systemmonitor zuerst, Inbox in Ticket 08).

2026-12-17 (Orchestrator): gebaut in Welle 3 (Lauf PR #49), Prüfung am Ende. Commits 2613d5853, baa8aaa3b, 0505645c5, d34cc48e1, 82c35b2a3, 5b8a4555f, 5cd54a620, d89310d74. check:fast: Typen grün, Vitest 9446 grün, oxlint einzeln grün (im Verbund SIGKILL); Lint-Tests gezielt 223/223; quality:change und fallow-Grenzen ohne Befund; Typprüfung +0,6 % Typen, im Rauschen. Abweichungen: zusätzliche fallow-Zone `renderer-frame`; `origin: 'user'` schaltet die Namensräume für Nutzer-Erweiterungen ein. Kriterium Q17 (Code beim ersten Gebrauch) nur teilweise: Beiträge kommen aus Daten, Seiten laden lazy, aber Fabriken der Renderer-Befehle laufen beim Setup der Umgebung; echtes Starten beim ersten Gebrauch geht an Ticket 09 (API v1, Kontextobjekt statt Composables).
