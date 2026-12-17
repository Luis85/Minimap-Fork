# Neue Kern-Erweiterung

Eine *Kern-Erweiterung* ist ein eingebauter Bereich der App, der seine Beiträge (Vertrag, Routen, Seiten, Befehle, Einstellungen, Texte) über die Liste der Erweiterungen anmeldet statt über die Sammelstellen des Kerns (erweiterungen/03, [ADR 0021](../adr/0021-eine-plugin-api-fuer-kern-und-nutzer.md), [Architektur](../../.scratch/erweiterungen/specs/architektur.md)). Der Host leitet aus der Liste ab, was sonst je Bereich in `contract/index.ts`, den Katalogen, `SETTINGS`, `app-menu-commands.ts`, `key-overview.ts`, `frame/pages.ts`, `MainPages.vue`, `EnvironmentView.vue`, `search/sources/actions.ts` und `routes/all.ts` stünde. Vorbild ab Ticket 04: der Systemmonitor.

Eine Erweiterung hat drei Teile, je Prozess einen, in drei Listen derselben Folge. Die Prozessgrenze erzwingt drei; `satisfies` lässt einen fehlenden Teil beim Übersetzen scheitern (TS1360). Haupt- und Renderer-Teil importieren sich nicht gegenseitig.

## Dateien in dieser Reihenfolge

1. **Daten** in `src/shared/plugins/<id>.ts` mit `definePlugin` (`src/shared/plugins/define.ts`), ohne Node und Vue: ESLint lädt den Vertrag samt dieser Datei über `runnerImport`.
   - `id`: Kleinbuchstaben, Ziffern und `-`, taugt für die CLI (Q24).
   - `contract`: die Bereiche des Vertrags, wie sie in `src/shared/contract/<bereich>.ts` stehen. Kern-Erweiterungen behalten ihre Bereiche und Kanäle (`monitor.*`, nicht `ext.<id>.*`).
   - `messages: { de, en }`: der eigene Teil des Katalogs, beide Sprachen Pflicht (Q19); `en` hat die Form von `de`.
   - `settings`: Schema mit Vorgabe je Schlüssel (`v.optional(schema, vorgabe)`), gespeichert unter dem Schlüssel selbst. Ein Schlüssel, den der Kern schon hat, scheitert beim Übersetzen (`Disjoint`).
   - `menuCommands`: Befehle des App-Menüs. Der Titel liest nur den eigenen Katalog (`title: (m) => m.<teil>.menu`), nie `Messages`, sonst entsteht ein Typ-Zyklus (TS2456). Den Platz im Menü nennt `before: '<Befehl des Kerns>'`, den in der Übersicht der Kürzel `overview: { area, before }` (Pflicht mit `keys`); ohne `before` steht er am Ende. Eine unbekannte ID lässt den Start scheitern. Das Symbol in der Suche steht als `icon` hier, nicht im Renderer-Teil.
   - `pages`: je Hauptseite ihr Name mit Angaben `filter` (Strg+F nimmt den Filter der Seite) und `hidden` (die Seite erfährt, ob sie verdeckt ist).
2. **Eintrag in `corePlugins`** (`src/shared/plugins/index.ts`).
3. **Haupt-Teil** in `src/main/ipc/plugins/<id>.ts` mit `defineMainPlugin` (`src/main/ipc/plugins/define.ts`): `routes(router, parts)` meldet je Bereich mit `router.area` an und gibt je Bereich das `Disposable` zurück; die vorhandene `route…`-Funktion aus `src/main/ipc/routes/` bleibt. `parts` nennt mit seinem Typ, was der Teil aus dem Zusammenbau braucht; Dienste baut er selbst aus Ports. Fehlt etwas in `RouteDependencies`, scheitert `routeAll` beim Übersetzen; dann kommen `routes/all.ts` und `app/compose.ts` dazu.
4. **Eintrag in `mainPlugins`** (`src/main/ipc/plugins/index.ts`), an derselben Stelle wie in `corePlugins`.
5. **Renderer-Teil** in `src/renderer/src/plugins/<id>.ts` mit `defineRendererPlugin` (`src/renderer/src/plugins/define.ts`): je Seite `component` (gleich geladen, etwa damit die Überschrift den Fokus bekommt) oder `load: () => import(…)` (erst beim Öffnen); je Befehl mit `window: true` eine Fabrik, die im Setup der Umgebung läuft und den Handler zurückgibt (darf Composables nutzen).
6. **Eintrag in `rendererPlugins`** (`src/renderer/src/plugins/index.ts`), an derselben Stelle.

Danach steht der Bereich nur in diesen drei Listen und seinen eigenen Dateien. Ihn wieder herauszunehmen heißt: die drei Einträge und die eigenen Dateien löschen, ohne fremde Datei unter `src/` (Probe aus Spike 02).

## Regeln

- **Erst erklären, dann starten (Q17):** Menü, Übersicht, Einstellungen, Katalog und Vertrag kommen aus den Daten; Code der Erweiterung läuft dafür nicht. Seiten mit `load` laden erst beim Öffnen; ein Haupt-Teil baut teure Dienste erst beim ersten Aufruf.
- **Bereich je Erweiterung (Q11):** Der Host startet jeden Haupt-Teil in einem eigenen Kind-`Scope` (`startMainPlugins`) und jeden Renderer-Teil in einem eigenen Effekt-Bereich (`usePluginScopes`). Was dort angemeldet wird, endet beim Abschalten; ein Haupt-Teil gibt darum alles, was er anmeldet, als `Disposable` zurück.
- **Namen:** Kern-Erweiterungen behalten Bereiche, Kanäle, Befehls-IDs und Schlüssel. `ext.<id>.*`, `<id>.<befehl>` und `<id>.<key>` gelten nur für Nutzer-Erweiterungen (`origin: 'user'`, [breaking-changes.md](../breaking-changes.md#erweiterungs-api)).
- **Disjunktheit:** Kern gegen Erweiterung prüft die Typprüfung (`withPlugins`, `inMenuOrder`: Meldung `plugin-collision:<name>`), Erweiterung gegen Erweiterung der Start (`plugin-duplicate:<art>:<name>`).
- **Grenzen:** Den Renderer-Teil importiert nur der Rahmen (`components/frame/`, Zone `renderer-plugins` in `.fallowrc.jsonc`); er typisiert Komponenten als `object`, weil reine Module `vue` nicht importieren.

## Tests

- Daten und Ableitungen: `tests/unit/shared/plugins/registry.test.ts` zeigt die Prüfungen mit Probe-Erweiterungen; die Tests des Bereichs (Vertrag, Katalog, Menü, Übersicht der Kürzel) bleiben, wie sie sind, und laufen gegen die Register.
- Routen: wie bisher mit `routeHarness` gegen die `route…`-Funktion; dass jeder Kanal genau einen Handler hat, prüft `tests/unit/main/ipc/routes/coverage.test.ts` über `routeAll`. Abschalten: `tests/unit/main/ipc/plugins/define.test.ts`.
- Folge: `tests/unit/shared/key-overview-order.test.ts` (Übersicht) und `tests/unit/main/adapters/electron/menu-template.test.ts` (Menü) fangen einen Befehl, der seinen Platz verliert.
