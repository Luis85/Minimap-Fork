---
stage: backlog
---
# 32: Erweiterungs-Entwicklung als Kern-Erweiterung, standardmäßig aus

**What to build:** Der Autoren-Weg wird eine Kern-Erweiterung „Erweiterungs-Entwicklung“, die standardmäßig aus ist. Dazu gehören der Entwicklermodus mit Entwicklungsordner, der MCP-Werkzeugsatz „extensions“, die Session-Vorlage „Neue Erweiterung“ und der Befehl „Neue Erweiterung…“. Wer keine Erweiterungen baut, sieht davon nichts. Lader, Vertrauensfrage und Erweiterungs-Host bleiben Kern. Abgespalten aus dem Review der Erweiterungs-Architektur vom 18. Dezember 2026 (Befund 8).

**Type:** task

**Blocked by:** 19, 21, 22, 26

**Status:** ready-for-agent

Plan: [spec.md](../spec.md) (Q7, Q8, Q11, Q17, Q25, Q35, Q36), Tickets [26](26-faehigkeiten-statt-einzel-haken.md), [13](13-autoren-weg-fuer-agenten.md), [17](17-mcp-werkzeuge-fuer-erweiterungen.md), [21](21-neue-erweiterung-in-der-befehlspalette.md), `docs/erweiterungs-api.md`, Glossar **Entwicklermodus**.

## Entscheidungen

Vom Nutzer am 2026-12-18 abgenommen. Befunde am Code tragen Pfad und Zeile.

1. Befund am Code, was heute zum Autoren-Weg gehört:
   - Haupt: `src/main/ipc/plugins/extension-development.ts`, `extension-tools.ts` (im Ordner des Hosts, nicht in einem Ordner je Erweiterung), `src/main/ipc/routes/extension-development.ts`, `src/main/adapters/extension-tools/`.
   - Geteilt: `src/shared/extension-tools/`, `src/shared/contract/extension-development.ts`.
   - Renderer: `src/renderer/src/stores/extension-development.ts`.
   - Verdrahtung: `routeExtensionDevelopment` in `src/main/ipc/routes/all.ts:286` und `extensionTools` (Zeile 205-206).
   Der Lader kennt den Entwicklermodus direkt: `development.covers` hebt die Vertrauensfrage für den Entwicklungsordner auf (`src/main/ipc/plugins/user-extensions.ts:46, 75, 129, 173, 235`).
2. „Standardmäßig aus“ gibt es noch nicht. Der Schalter ist eine Verbotsliste (`disabledPlugins`, `src/shared/settings.ts:218`), jede Kern-Erweiterung ist also an, bis jemand sie abschaltet.
   Wie wird eine Kern-Erweiterung standardmäßig aus? **Entschieden (Nutzer, 2026-12-18):** (c) ein Zustand je Erweiterung (`pluginSwitches: { <id>: 'on' | 'off' }`), der die Vorgabe aus den Daten nur überschreibt, wenn er gesetzt ist. Es ist ein Schlüssel statt zwei, und eine spätere Änderung der Vorgabe erreicht alle, die nie geschaltet haben. `disabledPlugins` wird beim Lesen übernommen (`docs/breaking-changes.md`). Verworfen: (a) `enabledByDefault: false` mit zweiter Liste `enabledPlugins`; (b) eine Vorgabe für `disabledPlugins` beim ersten Lesen.
3. Was wird aus dem eigenen Schalter des Entwicklermodus (`extension-development.set-on`)? **Entschieden (Nutzer, 2026-12-18):** (a) Er fällt weg: Die Erweiterung an heißt Entwicklermodus an, der Entwicklungsordner wird ihre Einstellung. Zwei Schalter für dasselbe verwirren; der Ordner bleibt eng gefasst wie heute. Verworfen: (b) der Schalter als Einstellung der Erweiterung.
4. Die Ausnahme von der Vertrauensfrage („Ordner ohne Vertrauensfrage“) darf nur eine eingebaute Erweiterung anbieten (im Code `origin: 'core'`, `src/shared/plugins/define.ts:22`). Das ist eine benannte Ausnahme von Q8: Eine Nutzer-Erweiterung, die die Vertrauensfrage aufheben könnte, höbe Q7 auf. Bietet eine Nutzer-Erweiterung sie an, weist der Host das ab. Ist die Erweiterung aus, gilt die Vertrauensfrage für jeden Ordner sofort wieder.
   Wie kommt die Ausnahme vom Lader weg? **Entschieden (Nutzer, 2026-12-18):** (a) als Fähigkeit des Kerns `trust-exemption` (Regel „ein Anbieter“, nur für `origin: 'core'`) nach [26](26-faehigkeiten-statt-einzel-haken.md); darum steht 26 unter „Blocked by“. Genau ein Anbieter, und der Kern fragt ihn nach fester Schnittstelle; das ist der Fall, für den 26 Fähigkeiten einführt. Verworfen: (b) ein Beitrag `trustExempt(root, id)` in `MainContributions`, weil das wieder ein Einzel-Haken wäre.
5. Die ID ist `extension-development`. Vertrag (`extension-development.*`), Ereignis `user-extensions.reloaded` und die Datei `userData/extension-development.json` behalten ihre Namen.

## Abnahmekriterien

- [ ] Eine Kern-Erweiterung kann in ihren Daten erklären, dass sie standardmäßig aus ist. Der Schalter ist `pluginSwitches: { <id>: 'on' | 'off' }` und überschreibt die Vorgabe aus den Daten nur, wenn er gesetzt ist (Entscheidung 2). Gespeicherte `disabledPlugins` werden beim Lesen übernommen und gelten weiter. Prüfweg: Unit-Test in `tests/unit/shared/settings.test.ts` (auch: geänderte Vorgabe erreicht einen nie gesetzten Schalter, ein gesetzter bleibt) und `tests/unit/shared/plugins/order.test.ts`.
- [ ] `extension-development` steht in den drei Listen und ist nach einer frischen Installation aus. Ohne sie gibt es keinen Abschnitt „Entwicklung“, keine Vorlage „Neue Erweiterung“, keinen Befehl „Neue Erweiterung…“ und keinen Werkzeugsatz „extensions“. Prüfweg: E2E-Journey mit frischem Profil; Grep nach `routeExtensionDevelopment` in `src/main/ipc/routes/all.ts` ohne Treffer.
- [ ] Der eigene Schalter des Entwicklermodus ist weg (Entscheidung 3): Erweiterung an heißt Entwicklermodus an, der Entwicklungsordner ist eine Einstellung der Erweiterung. Prüfweg: Grep nach `set-on` in `src/shared/contract/extension-development.ts` ohne Treffer; Unit-Test, dass der Entwicklungsordner aus der Einstellung der Erweiterung kommt.
- [ ] Der Lader kennt den Entwicklermodus nicht mehr direkt, sondern fragt die Fähigkeit `trust-exemption` (Entscheidung 4). Abschalten stellt die Vertrauensfrage für den Entwicklungsordner sofort wieder her, ohne Neustart. Prüfweg: Grep nach `ExtensionDevelopment` in `src/main/ipc/plugins/user-extensions.ts` ohne Treffer; `src/shared/capabilities/trust-exemption.ts` erklärt die Fähigkeit, und der Katalog-Test aus 26 kennt sie; Unit-Test mit Fake-Ordner.
- [ ] Bietet eine Nutzer-Erweiterung die Ausnahme von der Vertrauensfrage an (`trust-exemption` unter `capabilities`), weist der Host sie ab (Grund aus `FAILURE_REASONS`, beim Manifest `invalid-manifest` mit Pfad `capabilities`), und die Vertrauensfrage gilt für ihren Ordner weiter. Prüfweg: Unit-Test mit einer Probe über `manifestToPlugin`.
- [ ] Nach dem Abschalten bekommen Sessions mit Grant für „extensions“ auf `reload` und `status` einen Grund aus geschlossener Menge; neue Grants gibt es nicht. Prüfweg: Unit-Test unter `tests/unit/main/adapters/extension-tools/`.
- [ ] Die Probe „Entfernen“ ([22](22-probe-entfernen-automatisiert.md)) ist für `extension-development` grün; Lader, Vertrauensfrage und Erweiterungs-Host übersetzen ohne sie. Prüfweg: Befehl `npm run probe:remove -- extension-development`; CI-Job.
- [ ] `GLOSSARY.md` (**Entwicklermodus**), `docs/erweiterungs-api.md` und `docs/breaking-changes.md` sagen, dass der Autoren-Weg eine Kern-Erweiterung ist, die man einschaltet. Prüfweg: Grep nach `extension-development` in den drei Dateien.

## Plan

Stand 2026-12-18, Planungs-Subagent, am Code geprüft. Baut auf den Plänen auf:
- **19:** Haupt-Teil mit Kontext `{ api, own, closes, used, core }`; Start beim ersten Gebrauch über Stellvertreter (`core-activation.ts`); `environmentOpened` löst den Start aus; `mainPlugins`/`rendererPlugins` sind Sätze nach `id`; `RendererPlugin.commands` (Fabriken) fällt weg, ein Befehl öffnet eine Seite nur mit `opens`.
- **22:** `scripts/quality/plugin-removal.json` und `npm run probe:remove -- <id>`.
- **25:** Register `registerPlugins`, `manifestToPlugin`, `pluginProblem`.
- **26:** Katalog `src/shared/capabilities/` (`names.ts` mit `OFFERED_BY`/`userMayOffer`) und Register `createCapabilities(log, order)` mit `add/get/all/standIn`. Laut 26 entsteht das Register in `composeContributions`, vor `schemeParts` (am Code bestätigt: `compose.ts:158` vor `:180`).
- **34:** Testhelfer `startSwitched` in `tests/support/switched-plugins.ts`.
- **35:** drei Sperren für Nutzer; die Fälle mit dem Namen `trust-exemption` überlässt 35 diesem Ticket.

**21 ist am Code nicht umgesetzt.** Es gibt keinen Befehl in Palette oder Register, nur den Knopf in `ExtensionDeveloper.vue:55`. 32 nimmt an, dass 21 vorher landet, mit einer festen Befehls-ID (unten `new-extension`) und einem Ablauf, der in den Abschnitt „Entwicklung“ der Einstellungen springt und die Kennung fokussiert. Der Umsetzer prüft das am Code von 21.

### Befunde am Code über Entscheidung 1 hinaus

- **Session-Start:** Der Kern nutzt den Dienst der Erweiterung. `new-session.ts:139, 389` und `sessions/start-tools.ts` rufen `extensionTools.start`. `RouteDependencies.extensionTools` (`all.ts:205-206`) füllt `extension-host-parts.ts:113-123, 142`. Nach 26 geht so etwas nur über eine Fähigkeit (Offen 1). Das Studio hat dieselbe Form (`studioTool.start`, Ticket 30).
- **Port der Werkzeuge:** `extensionToolsHost` hängt in `AppParts.extensionHost.tools` (`host-parts.ts:131`). Gehört er der Erweiterung, wird er ein Port in `pluginPorts` (Howto, Schritt 3).
- **MCP-Prozess:** `adapters/mcp-server-process.ts`, `shared/mcp/server-switch.ts` (Art `extensions`) und `shared/claude/claude-cli.ts` (`extensionToolsStartArguments`) kennen den Server „extensions“. Den Typ `ExtensionTarget` aus `shared/extension-tools/tools.ts` lesen `shared/new-session.ts:96`, `contract/new-session.ts` und `renderer/src/sessions/dialog-preset.ts:73`.
- **Oberfläche des Kerns:**
  - `SettingsExtensionsGroup.vue` bindet den Store `extension-development` ein.
  - `SettingsExtensions.vue` bindet `ExtensionDeveloper.vue` ein, mit den Props `withDeveloper`, `developer`, `developerFolder` und `here`.
  - `ExtensionRow.vue:70` zeigt „Neu laden“ nur mit `developer && entry.development`.
  - Für Kern-Erweiterungen gibt es keinen Behälter „eigener Abschnitt in den Einstellungen“ (Q13, Architektur §5). `folderSettings` ist ein Verweis unter „Dieser Ordner“.
- **Texte:** Die Texte stehen im Kern-Katalog unter `extensions.developer.*` (`i18n/de/extensions.ts:~50-90`). Nur `reload` und `reloadOf` braucht der Kern weiter (`ExtensionRow`).
- **Vertrauensfrage sofort zurück:** Das gelingt nicht schon damit, dass `covers` falsch wird.
  - `folders[scope].ready` liefert weiter Bytes (`respond`).
  - `mainParts()` gibt den Haupt-Teil weiter an den Host, bis zum nächsten `list()`.
  - Heute liest erst `setOn → changed()` im Store die Liste neu (`stores/extension-development.ts:38`), und dieser Weg fällt weg.
- **Leser von `disabledPlugins`:**
  - Haupt: `switch.ts:47, 83`, `extension-host-parts.ts:103, 106, 126`, `extension-switch-events.ts:48, 61`, `routes/extension-events.ts:35`, `menu/menu.ts:103, 256`.
  - Renderer: `use-plugin-states.ts:29, 36-37`, `KeyOverviewDialog.vue:35`, `use-search-sources.ts:82`, `stores/plugin-failures.ts:34`, `stores/user-extensions.ts:91` (nach 25 `stores/plugin-register.ts`).
  - Dazu 16 Testdateien und `tests/e2e/jobs/16-minimap-einstellen/ausgangslage.mjs:18`.
- **Fake-API:** `tests/unit/fake-api.ts:131` antwortet auf `extensionDevelopment.state`.

### Festlegungen (aus Ticket, Spec und Hausstil)

- **Vorgabe in den Daten:** `PluginSpec.defaultSwitch?: 'on' | 'off'` (ohne Angabe `'on'`), nur in `definePlugin`. `manifestToPlugin` setzt es nie, Nutzer-Erweiterungen sind ohne Schalter an.
- **`pluginSwitches`:** `Record<id, 'on' | 'off'>` in `settings.json`, gilt für Kern und Nutzer wie bisher `disabledPlugins`.
  - Die aus-Liste rechnet eine Funktion: `switchedOff(list, switches)` in `src/shared/plugins/order.ts`. Sie liefert jede `id` mit `'off'` und jede Erweiterung der Liste mit `defaultSwitch: 'off'` ohne `'on'`.
  - Alle Leser oben gehen über sie und behalten `switchedOrder(list, aus)`.
  - Ein Schalten schreibt immer ausdrücklich `'on'` oder `'off'`.
- **Übernahme von `disabledPlugins`:**
  - `disabledPlugins` fällt aus `SETTINGS`.
  - `readSettings` liest einen gespeicherten `disabledPlugins` und macht jede gültige `id` zu `'off'`, wenn `pluginSwitches` für sie nichts sagt. Ein ausdrücklicher Eintrag gewinnt.
  - Der alte Schlüssel bleibt unberührt in der Datei („Unbekannte Schlüssel bleiben“). So bleibt eine Erweiterung, die einmal aus war und eingeschaltet wurde, auch nach erneutem Lesen an.
- **Fähigkeit `trust-exemption`:**
  - Haupt, Regel „ein Anbieter“, `OFFERED_BY: 'core'` für immer.
  - Methode `covers({ id, environment? }) → { value: boolean }`, `sync: true`. Ohne `environment` ist der Ort `userData/extensions/<id>`, sonst `<environment>/.minimap/extensions/<id>`. Den Pfad setzt die Erweiterung mit den Regeln ihrer `platform` zusammen, wie heute `covers(path, ...parts)`; der Lader kennt keine Plattform.
  - Der Lader fragt sie nur über `exemptOf(capabilities, log)` in `src/main/ipc/plugins/trust-exemption.ts` (Zone `plugin-host-main`). **Geschlossen bei Fehlern:** Nur `{ value: true }` hebt die Frage auf; kein Anbieter, `unavailable` oder ein Wurf heißt, die Frage gilt.
- **Vierte Sperre (zu den drei aus 35):** `createCapabilities.add(id, name, impl)` nimmt eine Fähigkeit mit `OFFERED_BY: 'core'` nur von einer `id` aus `order` des Kerns an. Sonst gibt es einen Eintrag im Protokoll und ein leeres `Disposable`.
- **Sofort ohne Neustart:**
  - `createCapabilities` bekommt `onChange(name, listener): Disposable`. Es meldet sich, wenn sich der Anbieter von `get(name)` ändert (`add`, Abbau).
  - `extension-host-parts.ts` hört auf `trust-exemption` und ruft dann `userExtensions.exemptionChanged()` und `host.refresh()`.
  - `exemptionChanged` nimmt jede ausgelieferte Erweiterung ohne Frage aus `folders[*].ready` (`Served.exempt`) und erhöht die Generation ihres Ordners. Danach liefert `respond` 404, `mainParts()` hat sie nicht mehr, und eine laufende Lesung schreibt nichts zurück.
  - Die Fenster: Der Store `user-extensions` liest die Liste neu, wenn sich `pluginSwitches` ändert (`watch`).
  - Reihenfolge: `settings.set` und `user-extensions.list` laufen über dieselbe Verbindung. Das Setzen gleicht im Hauptprozess synchron ab (`switch.ts`), also sieht die Liste den neuen Stand.
  - Wählt der Nutzer einen anderen Ordner, ruft die Route `choose-folder` dasselbe (`exemptionChanged`, `refresh`). Der Store liest danach neu wie heute.
- **Eigener Schalter weg (Entscheidung 3):**
  - `extension-development.set-on` fällt; `state` liefert `{ folder?, here }` ohne `on`.
  - `ExtensionDevelopment` verliert `setOn`, `state().on` und die Prüfung „nur solange an“. Läuft die Erweiterung, gilt der Ordner.
  - Die Datei `userData/extension-development.json` und `choose-folder` bleiben (Entscheidung 5, Offen 3).
  - Ein gespeichertes `on` wird nicht mehr gelesen (Offen 4).
- **Abschnitt in den Einstellungen:**
  - Neuer Behälter `settingsSection` im Renderer-Teil einer Kern-Erweiterung: eine Komponente unter ihrer Zeile in der Liste der Erweiterungen, unter den Feldern aus dem Schema, sichtbar, solange sie läuft und die Zeile offen ist.
  - Gleicher Name und Platz wie `settingsSection` für Nutzer in 29. Wer später landet, nutzt den Behälter des anderen.
  - „Entwicklung“ wird der Abschnitt der Erweiterung, nicht mehr ein fester Block des Kerns.
  - „Neu laden“ in `ExtensionRow` hängt nur noch an der Marke `development`. Die setzt der Lader nur, solange die Fähigkeit sie deckt.
- **Werkzeuge nach dem Abschalten (Kriterium 6):**
  - Das Gateway gehört dem Bereich der Erweiterung, als `closes(tools)`.
  - `close()` überschreibt jede Datei eines Grants mit `{ "off": true }` (0600, über `writeConfig`) und schließt die Pipe, **nur wenn die App weiterläuft** (`core.quitting()`, wie `quitting` in `composeContributions`). Beim Beenden endet der Bereich ebenso (`switchMainPlugins.dispose`), dann bleiben die Dateien, und der MCP-Prozess sagt weiter `app-not-running`. Der Umsetzer prüft am Code, dass `quitting` vor dem Abbau der Routen gesetzt ist.
  - `askApp` liest `off` als Grund `switched-off` (Offen 5).
  - Die gespeicherten Grants in `extension-tools.json` bleiben (Q23: abschalten, nicht deinstallieren).
  - Neue Grants gibt es nicht, weil ohne Anbieter `extensionToolsFor` keine Datei bekommt (Offen 1).
  - Wieder eingeschaltet schreibt `resume` die Dateien je Ordner neu.
- **Auslöser für `resume` unter 19:** `contributes.environmentOpened(own, root)` ruft `tools.resume(root)`, also nur die Grants dieses Ordners. `environmentOpened` startet die Erweiterung (Tabelle in 19). Ein `resume` aller Grants beim Start der App entfällt.
- **Einschalten:** Das Einschalten holt `environmentOpened` für schon offene Ordner nach (Howto, Regel „Schalter der Liste“), also schreibt `resume(root)` die Adresse der Pipe wieder in die Grants. Das Neulesen des Fensters geht über die Route `user-extensions.list`; sie ruft `host.refresh()` (`routes/user-extensions.ts:45-50`), also startet der Haupt-Teil der Erweiterung im Entwicklungsordner wieder.
- **MCP-Prozess „extensions“ bleibt Kern:**
  - Dazu gehören `src/main/adapters/extension-tools/**`, `src/shared/extension-tools/**`, `mcp-server-process.ts`, `server-switch.ts`, `claude-cli.ts`, das Feld `extension` des Starts und `APP_FILES.extensionDevelopment`/`extensionTools`.
  - Grund: Der Prozess läuft ohne App und ohne Liste, die Namen der Dateien bleiben (Entscheidung 5), und 30 hat dieselbe Lage beim Server „studio“.
  - In `plugin-removal.json` steht keiner davon unter `files`, also braucht keiner ein `except`. Die Grenze nennt ein Satz in der Liste.
  - Ohne die Erweiterung bekommt keine Session den Server: kein Grant, kein Anbieter von `extension-tools`, keine Vorlage, die `extension` setzt.

### Typen-Skizze

```ts
// src/shared/plugins/define.ts (PluginSpec)
/** Ohne Angabe an. Nur Kern; `pluginSwitches` überschreibt (erweiterungen/32). */
readonly defaultSwitch?: 'on' | 'off'

// src/shared/plugins/order.ts
export type PluginSwitches = Readonly<Record<string, 'on' | 'off'>>
/** Die abgeschalteten: ausdrücklich `off`, dazu Vorgabe `off` ohne ausdrückliches `on`. */
export function switchedOff(list: readonly Pick<Plugin, 'id' | 'defaultSwitch'>[], switches: PluginSwitches): string[]

// src/shared/settings.ts
pluginSwitches: v.optional(v.pipe(v.record(pluginId, v.picklist(['on', 'off'])), /* höchstens 200 */), () => ({}))
// readSettings: legacySwitches(stored) vor dem Lesen von `pluginSwitches` (ausdrücklich gewinnt)

// src/shared/capabilities/trust-exemption.ts
export const trustExemption = defineCapability({
  name: 'trust-exemption', rule: 'one',
  main: { methods: { covers: method({ input: v.object({ id: pluginId, environment: v.optional(absolutePathSchema) }), output: v.boolean(), reasons: [], sync: true }) } }
})
// Offen 1 (a): src/shared/capabilities/extension-tools.ts
export const extensionTools = defineCapability({
  name: 'extension-tools', rule: 'one',
  main: { methods: { start: method({ input: v.object({ environment: absolutePathSchema, target: extensionTarget }),
                                     output: v.object({ config: v.pipe(v.string(), v.maxLength(4096)) }), reasons: [], sync: false }) } }
})

// src/main/ipc/plugins/capabilities.ts (26), neu
onChange(name: CapabilityName, listener: () => void): Disposable

// src/main/ipc/plugins/trust-exemption.ts (neu, Host)
export function exemptOf(capabilities: Pick<Capabilities, 'get'>, log: Pick<Logger, 'error'>): (id: string, environment?: AbsolutePath) => boolean

// src/main/ipc/plugins/user-extensions.ts
interface Options { /* … */ exempt?: (id: string, environment?: AbsolutePath) => boolean }     // statt `development`
interface UserExtensions { /* ohne `development` */ exemptionChanged(): void }
```

### Dateien

Neu:
- `src/shared/plugins/extension-development/index.ts`: Daten mit folgenden Feldern:
  - `id`, `title`, `defaultSwitch: 'off'`;
  - `contract: { extensionDevelopment }`;
  - `messages`: Teil `extensionDevelopment`;
  - `settings: {}`;
  - `capabilities: ['trust-exemption', 'extension-tools']` (der zweite Name nach Offen 1);
  - der Befehl aus 21 mit derselben ID, Ablauf nach Offen 2.
- `src/shared/i18n/{de,en}/extension-development.ts`: Texte aus `extensions.developer.*` außer `reload` und `reloadOf`; neu `title` („Erweiterungs-Entwicklung“ / „Extension development“); `mode` fällt weg.
- `src/shared/capabilities/trust-exemption.ts`, nach Offen 1 auch `extension-tools.ts`.
- `src/main/ipc/plugins/extension-development/index.ts`: Haupt-Teil in der Form aus 19:
  - `provides`: Entwicklungsordner und Gateway; `closes(tools)`;
  - `routes`: `extensionDevelopment`;
  - `contributes.environmentOpened`: `resume(root)`;
  - `capabilities`: `trust-exemption` (`covers`) und, nach Offen 1, `extension-tools` (`start`).
- `src/main/ipc/plugins/trust-exemption.ts`: `exemptOf`.
- `src/renderer/src/plugins/extension-development/index.ts`: Renderer-Teil mit `pages: {}`, `settingsSection` und dem Befehl nach Offen 2.
- `tests/web/plugins/extension-development.ts`: `sample` und `defaults` (aus `fake-api.ts:131`).
- Fixture `fixtures/erweiterungen/manifeste/ungueltig/faehigkeit-nur-kern.json` (`capabilities: ['trust-exemption']`, `main`), falls 35 sie noch nicht anlegte.

Verschoben, in den Ordner der Erweiterung:
- `src/main/ipc/plugins/extension-development.ts` → `extension-development/development.ts`, ohne `on`/`setOn`.
- `src/main/ipc/plugins/extension-tools.ts` → `extension-development/tools-gateway.ts`, mit `resume(environment?)` und `close()`.
- `src/main/ipc/routes/extension-development.ts` → `extension-development/routes.ts`, ohne `setOn`; nach `choose` folgen `exemptionChanged` und `refresh`.
- `src/renderer/src/components/extensions/ExtensionDeveloper.vue` → `components/extension-development/ExtensionDeveloper.vue`, ohne Kästchen. Ist der Abschnitt, Props aus dem Store.
- Store `src/renderer/src/stores/extension-development.ts` bleibt, wo er ist (eigene Datei), ohne `setOn`.

Geändert:
- **Daten und Schalter:**
  - `src/shared/plugins/define.ts`: `defaultSwitch`.
  - `order.ts`: `switchedOff`, `PluginSwitches`.
  - `settings.ts`: `pluginSwitches`, `disabledPlugins` heraus, `legacySwitches` in `readSettings`.
- **Vertrag:** `src/shared/contract/extension-development.ts` ohne `setOn`, `state` ohne `on`. `src/shared/contract/index.ts`: `extensionDevelopment` heraus, kommt über die Daten der Erweiterung.
- **Katalog:** `src/shared/i18n/{de,en}/extensions.ts`: `developer.*` heraus bis auf `reload`/`reloadOf`.
- **Fähigkeiten:**
  - `src/shared/capabilities/names.ts`: `'trust-exemption'` (`OFFERED_BY: 'core'`, Kommentar „für immer, Q7“), nach Offen 1 `'extension-tools'` (`core`).
  - `index.ts`: Katalog-Eintrag.
  - `src/main/ipc/plugins/capabilities.ts`: `onChange`, Sperre in `add`.
- **Lader:** `src/main/ipc/plugins/user-extensions.ts`:
  - `development` → `exempt`; `NO_DEVELOPMENT`, `UserExtensions.development` und der Import `ExtensionDevelopment` fallen.
  - `Served.exempt`; `exemptionChanged`.
  - Marke `development` wie heute, aber aus `exempt`.
- **Zusammenbau:**
  - `src/main/app/scheme-parts.ts`: `exempt: exemptOf(capabilities, log)` statt `createExtensionDevelopment`; neuer Parameter `capabilities`.
  - `src/main/app/extension-host-parts.ts`:
    - `createExtensionTools`, `developmentFolder` und `tools.resume()` fallen;
    - `routes.extensionTools` fällt;
    - `onChange('trust-exemption')`;
    - die Schalter über `switchedOff`.
  - `src/main/app/compose.ts`: `capabilities` an `schemeParts` und `extensionHostParts` (1–2 Zeilen; 35 reicht es dort schon, wenn es gelandet ist).
  - `src/main/app/host-parts.ts`, `app-parts.ts`: `extensionToolsHost` aus `extensionHost.tools` als Port `extensionTools` (Fabrik mit `appFiles`) nach `pluginPorts`. `tests/unit/main/app/compose-fakes.ts` bekommt den Ersatz.
- **Routen:** `src/main/ipc/routes/all.ts`:
  - Import und Zeile `routeExtensionDevelopment` fallen (Z. 88, 286);
  - `extensionTools` fällt aus `RouteDependencies` (Z. 205-206);
  - `'development'` fällt aus `userExtensions`-`Pick` (Z. 107).
- **Session-Start:** `src/main/sessions/new-session.ts`, `start-tools.ts`: `extensionToolsFor(capabilities.get('extension-tools'), …)` statt `dependencies.extensionTools` (Offen 1).
- **Leser des Schalters:** die Leser aus den Befunden über `switchedOff(corePlugins bzw. Register, settings.pluginSwitches)`; `onSet`-Vergleiche auf `'pluginSwitches'`; `use-plugin-states.ts` schreibt `{ ...switches, [id]: on ? 'on' : 'off' }`.
- **Renderer:**
  - `src/renderer/src/stores/user-extensions.ts`: `watch` auf `pluginSwitches` → `load()`.
  - `src/renderer/src/plugins/define.ts`: `settingsSection?: object` in `RendererPlugin` und `SlotPart`.
  - `src/renderer/src/frame/plugin-slots.ts`: `settingsSections: Record<id, object>` in `PluginSlots`/`mergeSlots`.
  - `src/renderer/src/stores/plugin-slots.ts`: dazu.
  - `components/settings/SettingsExtensionsGroup.vue`: ohne Store `extension-development`; reicht `slots.settingsSections`.
  - `components/extensions/SettingsExtensions.vue`: ohne `withDeveloper`, `developer`, `developerFolder`, `here` und deren Ereignisse; `sections` an die Zeile.
  - `ExtensionRow.vue`: ohne `developer`; Abschnitt unter den Feldern; aufklappbar auch ohne Schema-Felder, wenn es einen Abschnitt gibt.
- **Werkzeuge:** `src/shared/extension-tools/tools.ts` und `src/main/adapters/extension-tools/ask-app.ts`: `grantFileSchema` nimmt `{ off: true }` an, Grund `switched-off` (Offen 5).
- **Drei Listen:** je ein Eintrag (`corePlugins`, `mainPlugins`, `rendererPlugins`) nach `worktrees`.
- **Probe:** `scripts/quality/plugin-removal.json`, Eintrag `extension-development` (Muster siehe Schritt 9).
- **Tests der Fake-API:** `tests/unit/fake-api.ts`: Z. 131 fällt (kommt aus `tests/web/plugins/extension-development.ts`).
- **E2E:** `tests/e2e/jobs/16-minimap-einstellen/ausgangslage.mjs`: `pluginSwitches: {}` statt `disabledPlugins: []`.
- **Erzeugt:** `packages/extension-api/types/**`, falls `names.ts` im Paket steht (26, Schritt 9).

Gelöscht: nur durch die Verschiebungen. Weg sind `UserExtensions.development`, `extension-development.set-on`, `RouteDependencies.extensionTools`, `ExtensionHostAppParts.tools` und die Einstellung `disabledPlugins` in `SETTINGS`.

### Schritte

1. **Schalter mit Vorgabe** (Kriterium 1).
   - `defaultSwitch`, `switchedOff`, `pluginSwitches` mit `legacySwitches`.
   - Dann alle Leser und die `onSet`-Vergleiche umstellen, Haupt und Renderer, auch `tests/support/switched-plugins.ts` (34) und das Register (25).
   - Danach gibt es kein `disabledPlugins` mehr in `src/` außer in `legacySwitches` und seinem Kommentar.
2. **Fähigkeit und Sperren** (Kriterien 4, 5).
   - `trust-exemption.ts`, Name in `names.ts`, Katalog.
   - `onChange` und Sperre 4 in `capabilities.ts`.
   - Die Fälle mit Namen aus 35: Katalog, Manifest, Register mit Spread, `validate_manifest` und, wenn 35 gelandet ist, Fall (f) in `host-capabilities.test.ts`. Ist 35 noch nicht gelandet, vermerkt der Umsetzer unter `## Comments` von 35, dass dort nur Fall (f) fehlt.
3. **Lader ohne Entwicklermodus** (Kriterium 4).
   - `exempt`, `exemptionChanged`, `exemptOf`.
   - `scheme-parts.ts`, `compose.ts`, `extension-host-parts.ts` mit `onChange`.
   - Der Store `user-extensions` liest neu, wenn sich `pluginSwitches` ändert.
4. **Daten der Erweiterung** (Kriterien 2, 3).
   - `src/shared/plugins/extension-development/`, Katalog-Teil, Vertrag ohne `set-on`.
   - `contract/index.ts`.
   - Eintrag in `corePlugins`.
5. **Haupt-Teil** (Kriterien 2, 3, 6).
   - `development.ts` und `tools-gateway.ts` verschieben und vereinfachen (`close`, `resume(root)`).
   - `routes.ts`, `index.ts`, Port `extensionTools` in `pluginPorts`.
   - `all.ts` und `extension-host-parts.ts` entschlacken.
   - Fähigkeit `extension-tools` und `new-session.ts` nach Offen 1.
   - `ask-app.ts` mit `switched-off`.
   - Eintrag in `mainPlugins`.
6. **Behälter `settingsSection`** (Kriterium 2).
   - `define.ts` (Renderer), `plugin-slots.ts`, Store.
   - `SettingsExtensionsGroup.vue`, `SettingsExtensions.vue`, `ExtensionRow.vue`.
7. **Renderer-Teil** (Kriterien 2, 3).
   - `ExtensionDeveloper.vue` als Abschnitt, Store ohne `setOn`.
   - Befehl aus 21 nach Offen 2.
   - Eintrag in `rendererPlugins`.
   - `tests/web/plugins/extension-development.ts`.
8. **Katalog aufräumen:** `extensions.developer` bis auf `reload`/`reloadOf` streichen; fallow meldet Reste.
9. **Probe „Entfernen“** (Kriterium 7).
   - Eintrag in `plugin-removal.json`, `files`:
     - `src/shared/plugins/extension-development/**`, `src/main/ipc/plugins/extension-development/**`, `src/renderer/src/plugins/extension-development/**`;
     - `src/shared/contract/extension-development.ts`, `src/shared/i18n/*/extension-development.ts`, `src/renderer/src/stores/extension-development.ts`, `src/renderer/src/components/extension-development/**`;
     - die eigenen Tests, `tests/web/plugins/extension-development.ts`.
   - Nicht in `files`: die Dateien der Fähigkeiten (`src/shared/capabilities/trust-exemption.ts`, `extension-tools.ts`) gehören zum Katalog des Kerns, `trust-exemption.ts` im Host (`exemptOf`) ebenso.
   - Commit, dann `npm run probe:remove -- extension-development`.
10. **E2E und Doku** (Kriterien 2, 8), siehe unten.

### Tests

| Datei | Projekt | Was |
|---|---|---|
| `tests/unit/shared/settings.test.ts` | node | Kriterium 1: `pluginSwitches` leer → Vorgabe; gespeichertes `disabledPlugins: ['inbox']` → `inbox` `off`; zusätzlich `pluginSwitches: { inbox: 'on' }` → an (ausdrücklich gewinnt, auch nach erneutem Lesen); ungültige `id` fällt still weg; `fixtures/app-settings/settings-2026-12.json` bleibt lesbar. |
| `tests/unit/shared/plugins/order.test.ts` | node | Kriterium 1: `switchedOff` mit Probe `defaultSwitch: 'off'`: nie gesetzt → aus; `'on'` → an. Vorgabe der Probe auf `'on'` geändert → ein nie gesetzter Schalter folgt, ein gesetzter `'off'` bleibt. Nutzer-IDs ohne Eintrag in der Liste: nur ausdrücklich `'off'`. |
| `tests/unit/shared/plugins/extension-development.test.ts` (neu) | node | aus der Liste, `defaultSwitch: 'off'`, Namen bleiben (`extension-development.*`, Befehls-ID aus 21), Text de/en im eigenen Katalog |
| `tests/unit/shared/capabilities/catalog.test.ts` | node | `trust-exemption` ist `core` und `userMayOffer('trust-exemption') === false`, unabhängig von `sync` (Auftrag aus 35); ebenso `extension-tools` |
| `tests/unit/shared/extension-api/manifest.test.ts`, `tests/unit/main/adapters/extension-tools/offline.test.ts` | node | Kriterium 5: `faehigkeit-nur-kern.json` → `invalid-manifest`, `issues: ['capabilities']`; `validate_manifest` meldet den Pfad |
| `tests/unit/shared/plugins/register.test.ts` | node | Kriterium 5: Probe über `manifestToPlugin` mit Spread `capabilities: ['trust-exemption']` → `invalid-manifest` |
| `tests/unit/main/ipc/plugins/capabilities.test.ts` | node | `onChange` bei `add` und Abbau, nicht bei einem zweiten, zurückstehenden Anbieter; Sperre 4: `add('probe-user', 'trust-exemption', …)` meldet nichts an |
| `tests/unit/main/ipc/plugins/user-extensions-exemption.test.ts` (aus `user-extensions-development.test.ts`) | node | Kriterium 4 mit Fake-Ordner (`fakeFiles`): Probe-Anbieter deckt `.minimap/extensions/probe` → `ready`, Marke `development`, `respond` liefert, `mainParts` hat sie. Anbieter weg, dann `exemptionChanged` → `list()` `untrusted`, `respond` 404, `mainParts` leer. Anbieter gibt `unavailable` oder wirft → Frage gilt. Nutzer-Erweiterung mit `trust-exemption` im Manifest → `failed`/`invalid-manifest`, die zweite im Ordner bleibt `untrusted`. |
| `tests/unit/main/ipc/plugins/extension-development/development.test.ts` (aus `extension-development.test.ts`) | node | Kriterium 3: Der Ordner kommt aus `extension-development.json`, ohne `on`; ein altes `{ on: false, folder }` zählt; die Prüfung „Ordner einer Erweiterung“ bleibt |
| `tests/unit/main/ipc/plugins/extension-development/routes.test.ts` (aus `routes/extension-development.test.ts`) | node | `state` ohne `on`; `choose-folder` ruft `exemptionChanged` und `refresh` |
| `tests/unit/main/ipc/plugins/extension-development/tools-gateway.test.ts` (aus `extension-tools.test.ts`) | node | wie bisher, dazu: `close()` schreibt `{ off: true }` in jede Datei eines Grants, solange die App läuft; beim Beenden (`quitting`) bleiben die Dateien; `resume(root)` nur für Grants von `root` |
| `tests/unit/main/ipc/plugins/extension-development/tools-gateway.integration.test.ts` (aus `tests/unit/main/app/extension-tools-gateway.test.ts`) | node | echter Adapter, Gateway und MCP-Server wie bisher; dazu aus → `switched-off`, Abbau beim Beenden → `app-not-running`, aus und wieder an bei offenem Ordner → die Datei des Grants trägt wieder eine Adresse, `extension_status` antwortet |
| `tests/unit/main/ipc/plugins/extension-development/index.test.ts` (neu) | node | über `startSwitched`: frisch aus → kein Kanal `extension-development.*`, `get('trust-exemption')` und `get('extension-tools')` `undefined`. `'on'` → beides da, erster `covers` aktiviert. `'off'` → beides weg ohne Neustart, `onChange` kam. |
| `tests/unit/main/adapters/extension-tools/ask-app.test.ts` (neu) bzw. `server.test.ts` | node | Kriterium 6: Datei des Grants `{ off: true }` → `reload_extension` und `extension_status` liefern `switched-off`; tote Pipe weiter `app-not-running` |
| `tests/unit/main/sessions/new-session*.test.ts` | node | mit Anbieter von `extension-tools` → `extensionToolsConfig`; ohne → keiner (Offen 1) |
| `tests/unit/main/ipc/plugins/extension-development/autoren-weg.test.ts` (aus `plugins/autoren-weg.test.ts`) | node | eigener Test der Erweiterung, mit `pluginSwitches: { 'extension-development': 'on' }`; aus und wieder an → der Haupt-Teil im Entwicklungsordner startet wieder (`refresh` über `list`) |
| `tests/unit/main/ipc/plugins/{switch,extension-switch-events}.test.ts`, `routes/extension-events.test.ts`, `menu/menu.test.ts`, `main/settings/settings.test.ts`, `main/app/extension-host-parts.test.ts`, `main/sessions/new-session.extension-tools.test.ts` | node | Kern-Tests: auf `pluginSwitches`; Vorgabe aus startet nicht; `extension-host-parts` ohne Werkzeuge, mit `onChange` und einer Probe als Anbieter; `new-session` mit einer Probe als Anbieter von `extension-tools`, nie mit dem echten Gateway |
| `tests/unit/renderer/src/composables/use-plugin-states.node.test.ts`, `use-extension-list.node.test.ts`, `stores/{plugin-failures,user-extensions}.node.test.ts`, `extensions/user-entries.node.test.ts` | renderer-node | `pluginSwitches`; Schalten schreibt ausdrücklich; `extension-development` steht frisch als „aus“; der Store liest bei Änderung neu |
| `tests/unit/renderer/src/plugins/extension-development.node.test.ts` (neu) | renderer-node | Teil hat `settingsSection`; Befehl nach Offen 2 |
| `tests/unit/renderer/src/stores/extension-development.node.test.ts` | renderer-node | ohne `setOn`; `newExtension` unverändert |
| `tests/unit/renderer/src/components/extensions/SettingsExtensions.test.ts`, `settings/SettingsExtensionsGroup.test.ts`, `dialogs/KeyOverviewDialog.test.ts`, `stores/sidebar.test.ts` | dom | Abschnitt nur mit laufender Erweiterung (Slots); „Neu laden“ nur mit Marke; Befehl aus der Übersicht, solange aus |
| Abzweig in `tests/e2e/jobs/16-minimap-einstellen/erweiterung-abschalten.e2e.mjs` (Use Case 5; Schritte in `job.md` ergänzen). Wird es ein eigener Use Case `erweiterungen-entwickeln.e2e.mjs`, kommt er in `job.md` und in den Katalog in `docs/e2e-teststrategie.md`. | e2e | Kriterium 2, frisches Profil:<br>1. Einstellungen › Erweiterungen: „Erweiterungs-Entwicklung“ steht als „aus“, kein Abschnitt „Entwicklung“, „Neue Erweiterung…“ nicht in der Suche.<br>2. Einschalten: Abschnitt mit „Ordner wählen“, Befehl in der Suche.<br>3. Neustart: bleibt an.<br>4. Ausschalten: weg.<br>Grenze: `settings.json`, Routen im Hauptprozess, Menü. |
| `tests/lint/zone-der-erweiterungen.test.ts`, `plugin-removal-list.test.ts`, `feste-texte.test.ts`, `typenpaket.test.ts` | lint | grün |

Kein neuer Fake außer dem Port `extensionTools` in `compose-fakes.ts`. `tests/e2e/build/main.ts:64` reicht `pluginPorts` schon mit Spread weiter; der Umsetzer prüft, dass der E2E-Bau den Port bekommt.

**Eigene Tests der Erweiterung (in `files` der Probe):** alles unter `tests/unit/{shared,main/ipc,renderer/src}/plugins/extension-development*`, dazu `tests/unit/renderer/src/stores/extension-development.node.test.ts`, `tests/web/plugins/extension-development.ts` und der E2E-Abzweig, falls er in eigener Datei steht. **Tests des Kerns** übersetzen ohne die Erweiterung: `user-extensions-exemption`, `extension-host-parts`, `new-session.extension-tools`, `SettingsExtensions*`, `tests/unit/main/adapters/extension-tools/**`, `tests/unit/shared/extension-tools/**`, `server-switch.test.ts`. Sie nutzen Probe-Anbieter und Probe-Slots, nie `ExtensionDeveloper` oder das echte Gateway.

### Prüfbefehle für den Umsetzer

- Typprüfungen, inkrementell wie `npm run typecheck`:
  - `npx tsc --noEmit --incremental --tsBuildInfoFile .tsbuildinfo/node.tsbuildinfo -p tsconfig.node.json`
  - `node --max-old-space-size=4096 node_modules/vue-tsc/bin/vue-tsc.js --noEmit --incremental --tsBuildInfoFile .tsbuildinfo/web.tsbuildinfo -p tsconfig.web.json`
  - `npx tsc --noEmit --incremental --tsBuildInfoFile .tsbuildinfo/e2e.tsbuildinfo -p tests/e2e/tsconfig.e2e.json`
- Tests:
  - `npx vitest run --project node tests/unit/shared/settings.test.ts tests/unit/shared/plugins tests/unit/shared/capabilities tests/unit/shared/extension-api tests/unit/main/ipc/plugins tests/unit/main/ipc/routes tests/unit/main/adapters/extension-tools tests/unit/main/app tests/unit/main/menu tests/unit/main/settings tests/unit/main/sessions`
  - `npx vitest run --project renderer-node tests/unit/renderer/src/plugins tests/unit/renderer/src/composables tests/unit/renderer/src/stores tests/unit/renderer/src/extensions`
  - `npx vitest run --project dom tests/unit/renderer/src/components/extensions tests/unit/renderer/src/components/settings tests/unit/renderer/src/components/dialogs`
- Lint: `npx vitest run --project lint tests/lint/zone-der-erweiterungen.test.ts tests/lint/plugin-removal-list.test.ts tests/lint/feste-texte.test.ts tests/lint/typenpaket.test.ts tests/lint/ergebnisformen.test.ts`, `npx oxlint`, `npm run quality:change`.
- Greps der Kriterien:
  - `routeExtensionDevelopment` in `src/main/ipc/routes/all.ts` (leer);
  - `set-on` in `src/shared/contract/extension-development.ts` (leer);
  - `ExtensionDevelopment` in `src/main/ipc/plugins/user-extensions.ts` (leer);
  - `disabledPlugins` in `src/` (nur `legacySwitches`);
  - `extension-development` in `GLOSSARY.md`, `docs/erweiterungs-api.md` und `docs/breaking-changes.md`.
- Probe: committen, dann `npm run probe:remove -- extension-development` (allein auf dem Rechner, 3–5 min).
- E2E: `npm run build:e2e`, dann `node tests/e2e/run.mjs --files=16` und `node tests/e2e/run.mjs --affected`.

### Doku

- `docs/breaking-changes.md`:
  - §Schlüssel der Einstellungen: „`disabledPlugins` wird `pluginSwitches` (erweiterungen/32). Ein gespeichertes `disabledPlugins` liest der Kern weiter als `off` je `id`, solange `pluginSwitches` für sie nichts sagt; der alte Schlüssel bleibt in der Datei.“
  - §Erweiterungs-API, neuer Absatz, Skizze:
    > **Erweiterungs-Entwicklung als Kern-Erweiterung, standardmäßig aus** (erweiterungen/32, Stand <Datum>):
    > - Der Autoren-Weg ist die Kern-Erweiterung `extension-development`: Entwicklungsordner, Werkzeugsatz „extensions“, Vorlage und Befehl „Neue Erweiterung…“. Nach einer frischen Installation ist sie aus.
    > - Neu in den Daten: `defaultSwitch`. Der Schalter ist `pluginSwitches: { <id>: 'on' | 'off' }` und überschreibt die Vorgabe nur, wenn er gesetzt ist.
    > - Weg: `extension-development.set-on` und `on` in `extension-development.state`. Die Erweiterung an heißt Entwicklermodus an.
    > - Ein gespeichertes `on` in `userData/extension-development.json` gilt nicht mehr (Offen 4). Weg: die Erweiterung einmal einschalten; der Ordner bleibt.
    > - Neue Fähigkeit `trust-exemption`, nur für Kern-Erweiterungen. Im Manifest ist sie `invalid-manifest` mit Pfad `capabilities`.
    > - Neu: der Behälter `settingsSection` für Kern-Erweiterungen und, nach Offen 1, die Fähigkeit `extension-tools`.
    > - Werkzeuge: neuer Grund `switched-off` für `reload_extension` und `extension_status`, wenn die Erweiterung aus ist.
    > - Weg für bestehende Erweiterungen: keiner. Wer Erweiterungen baut, schaltet „Erweiterungs-Entwicklung“ ein.
- `docs/erweiterungs-api.md`:
  - Z. 149 (Ausnahme): „nur solange die Kern-Erweiterung `extension-development` läuft (Fähigkeit `trust-exemption`, nur Kern)“.
  - Z. 192 (Gateway): `switched-off`.
  - §„Entwicklermodus und Vorlage“ (Z. 195-203) neu: einschalten statt Schalter, Abschnitt der Erweiterung, Befehl „Neue Erweiterung…“, Abschalten stellt die Frage sofort wieder her.
  - Tabelle des Manifests, Zeile `capabilities`: `trust-exemption` nie.
- `docs/howto/neue-kern-erweiterung.md`:
  - Schritt 1: `defaultSwitch`.
  - Renderer-Teil: `settingsSection`.
  - Regel „Schalter der Liste“ (Z. 53): `pluginSwitches` statt `disabledPlugins`.
  - Abschnitt „Fähigkeiten“ (26): `trust-exemption` als Beispiel einer Fähigkeit nur für den Kern.
- `.scratch/erweiterungen/specs/architektur.md`:
  - §3, Zeile Schalter: `pluginSwitches` mit Vorgabe aus den Daten.
  - §5: Zeile „Einstellungen“ um `settingsSection` für Kern und Nutzer ergänzen; Zeile „Fähigkeit“ um `trust-exemption` (nur Kern, Q7).
  - §10: Gateway und Grants gehören der Kern-Erweiterung `extension-development`; der MCP-Prozess bleibt Kern.
- `docs/architecture.md` Z. 118, 127, 129: `disabledPlugins` → `pluginSwitches` (mit Vorgabe aus `defaultSwitch`).
- `GLOSSARY.md` **Entwicklermodus**: „Die Kern-Erweiterung „Erweiterungs-Entwicklung“ (`extension-development`), standardmäßig aus. Ist sie an, gilt ihr **Entwicklungsordner** … Die Ausnahme bietet sie als Fähigkeit `trust-exemption` an, die nur eine Kern-Erweiterung anbieten darf. Im Code `src/main/ipc/plugins/extension-development/`.“ Der Satz „Ein Schalter unter Einstellungen › Erweiterungen › Entwicklung“ fällt.

### Gemeinsame Dateien

- **Angefasst:**
  - `src/main/ipc/routes/all.ts`: Import und Zeile `routeExtensionDevelopment`, `RouteDependencies.extensionTools` (Z. 205-206), `'development'` im `Pick` (Z. 107).
  - `compose.ts`: 1–2 Zeilen (`capabilities` an `schemeParts`/`extensionHostParts`).
  - `src/renderer/src/frame/plugin-slots.ts`: `settingsSections`.
  - Die drei Listen: je ein Eintrag nach `worktrees`.
  - **Nicht** angefasst: `contributions.ts`.
- **Mit 30 geteilt:**
  - In allen vier oben genannten Dateien. Die Felder `browser`/`studioTool`/`extensionTools` in `RouteDependencies` stehen in benachbarten Zeilen (201-206), ein Konflikt ist sicher.
  - `host-parts.ts`/`app-parts.ts` (`pluginPorts`), `compose-fakes.ts`.
  - `new-session.ts`/`start-tools.ts` (`studioTool`/`extensionTools`, Offen 1).
  - `mcp-server-process.ts`, `server-switch.ts`, `claude-cli.ts` (wenn 30 die MCP-Arten anders schneidet).
  - `scripts/quality/plugin-removal.json`.
  - `define.ts` (shared, Renderer), Howto, `breaking-changes.md`, `GLOSSARY.md`, Architektur.
  - Empfehlung: 32 vor 30 mergen (Lieferstufe 11); 30 setzt dann auf `settingsSection`, `pluginSwitches` und die Form aus Offen 1.
- **Mit anderen:**
  - `capabilities.ts`, `names.ts`, `index.ts` mit 26, 27, 35;
  - `user-extensions.ts`, `extension-host-parts.ts` mit 19, 25, 35;
  - `settingsSection` mit 29;
  - die Leser des Schalters mit 25 (`plugin-register`) und 34 (`switched-plugins.ts`).

### Risiken

- **Vorgabe nach dem Update:** Wer heute den Entwicklermodus nutzt, findet ihn aus (Offen 4). Der gewählte Ordner bleibt gespeichert.
- **Werkzeuge ohne App nach dem Abschalten:** `scaffold_extension`, `validate_manifest`, `build_extension`, `describe_api` und `list_events` laufen im MCP-Prozess weiter, solange eine Session ihn hat. Sie schreiben nur in den Ordner der einen Erweiterung (Q36), und die Vertrauensfrage gilt wieder. Kriterium 6 nennt nur `reload` und `status`.
- **Lazy Start (19):** Ohne geöffneten Ordner startet die Erweiterung erst beim ersten `covers` oder Aufruf. Grants werden erst beim Öffnen ihres Ordners erneuert; vorher antwortet der MCP-Prozess `app-not-running`. So geht es auch heute, bis der Kern läuft.
- **Reihenfolge beim Schalten:** Das Neulesen im Fenster setzt voraus, dass `settings.set` im Hauptprozess synchron abgleicht, bevor `user-extensions.list` ankommt. Ein Test in `user-extensions.node.test.ts` belegt nur das Fenster. Im Hauptprozess deckt es `exemptionChanged` über `onChange` unabhängig davon.
- **Zeilen:** `all.ts` (444) schrumpft, `compose.ts` (498) wächst um höchstens 1 Code-Zeile; vorher `max-lines` gegen `eslint-suppressions.json` prüfen. `ExtensionRow.vue` und `SettingsExtensions.vue` bleiben klein.
- **21 noch offen:** Landet 21 mit anderem Ablauf, passt sich nur Schritt 7 an (Offen 2).

### Offen (Nutzer)

1. **Werkzeugsatz beim Start einer Session.** Der Kern (`new-session.ts`) braucht den Dienst `start` der Erweiterung.
   - (a) Eine zweite Fähigkeit nur für den Kern: `extension-tools`, Haupt, ein Anbieter, `start({ environment, target }) → { value: { config } }`. Ohne Anbieter bekommt die Session keinen Server.
   - (b) Eine gemeinsame Fähigkeit `session-tools` (Regel „viele“) für „extensions“ und „studio“, zusammen mit 30.
   - (c) Ein Beitrag in `MainContributions`. Das ist ein Einzel-Haken, den 26 ausschließt.
   - **Empfehlung (a).** Das Studio hat einen anderen Lebenslauf (`bind`/`cancel`); 30 kann (b) später aus beiden bauen.
2. **„Neue Erweiterung…“ nach 19 ohne Fabriken.** Der Befehl aus 21 zieht in die Daten der Erweiterung, mit derselben ID. 19 kennt im Renderer-Teil aber nur `opens: <eigene Seite>`.
   - (a) Der Befehl wird ein Eintrag in `uiCommands` (Palette und Übersicht, kein Menü, wie 21 es verlangt). 19 kennt `opens` nur an `menuCommands`, die `menu` und `section` verlangen. `opens` gilt dann auch für `PluginUiCommand` und bekommt die Form `{ settings: true }`: Der Befehl springt zur eigenen Zeile in Einstellungen › Erweiterungen, klappt sie auf und fokussiert den Abschnitt (`settingsSection`). Das ist allgemein und reine Daten. Hat 21 den Befehl ins App-Menü gelegt, bleibt er in `menuCommands` mit demselben `opens`.
   - (b) Eine eigene Seite „Neue Erweiterung“ mit dem Feld für die Kennung.
   - (c) Eine Ausnahme von 19: eine Fabrik für diesen Befehl.
   - **Empfehlung (a).** Sie passt zu Q17, und der Ablauf ist derselbe wie in den Einstellungen (Kriterium von 21).
3. **Wo der Entwicklungsordner steht (Entscheidung 3 „Einstellung der Erweiterung“).**
   - (a) Er bleibt in `userData/extension-development.json` und kommt nur über `choose-folder`. Er erscheint im eigenen Abschnitt der Erweiterung, ihrer Einstellung in der Liste.
   - (b) Ein Schlüssel im Schema der Erweiterung in `settings.json` (`v.string()`). Den könnte jeder Renderer-Teil über `settings.set` setzen, und der Ordner käme damit über den Vertrag. Das hebt die Grenze aus Q36 auf.
   - **Empfehlung (a).** Kriterium 3 liest dann „Einstellung der Erweiterung“ als ihren Abschnitt, nicht als Schlüssel in `settings.json` (Abweichungen).
4. **Gespeichertes `on: true` aus `extension-development.json`.**
   - (a) Keine Übernahme: Nach dem Update ist die Erweiterung aus; `breaking-changes.md` sagt „einmal einschalten“.
   - (b) Übernahme beim Start: Der Kern liest die Datei der Erweiterung und setzt `pluginSwitches['extension-development'] = 'on'`. Dann kennt der Kern eine Datei der Erweiterung, und die Probe „Entfernen“ braucht eine Ausnahme.
   - **Empfehlung (a)** (Q27, vor der Veröffentlichung). Der Ordner bleibt gespeichert.
5. **Grund für `reload_extension`/`extension_status` nach dem Abschalten (Kriterium 6).**
   - (a) Ein neuer Grund `switched-off` in `EXTENSION_TOOL_REASONS`. Die Erweiterung schreibt beim Abschalten `{ off: true }` in die Dateien der Grants. Der Agent kann dem Nutzer sagen, was er einschalten muss.
   - (b) `not-granted` ohne neuen Grund: Dateien ohne Adresse. Das stimmt, sagt aber nicht, warum.
   - (c) `app-not-running`: Die Pipe ist zu. Das Wort ist falsch.
   - **Empfehlung (a)**, mit Eintrag in `breaking-changes.md`. Das Wort ist dasselbe wie `extension.disabled` mit `switched-off`.

### Abweichungen vom Ticket

- **Zweite Fähigkeit nur für den Kern:** `extension-tools` (Offen 1), nötig, weil der Kern beim Start einer Session den Dienst der Erweiterung nutzt. Das Ticket nennt nur `trust-exemption`.
- **Kriterium 3:** Die „Einstellung der Erweiterung“ ist ihr Abschnitt in der Liste, gespeichert wie bisher in `extension-development.json` (Offen 3), kein Schlüssel in `settings.json`. Die Datei behält dabei ihren Namen (Entscheidung 5).
- **Kriterium 2, „keinen Werkzeugsatz“:** Der MCP-Prozess „extensions“ und seine Adapter bleiben Kern (Festlegungen). Ohne die Erweiterung gibt es keinen Grant und keine Datei für `--mcp-config`, also keinen Werkzeugsatz in einer Session.
- **Neuer Behälter `settingsSection` für Kern-Erweiterungen:** Ohne ihn hätte der Ordner keinen Platz. Er teilt Name und Platz mit 29.
- **Über das Ticket hinaus:**
  - `onChange` im Register der Fähigkeiten, `exemptionChanged` im Lader und Sperre 4 in `add`. Ohne sie gälte Kriterium 4 („sofort, ohne Neustart“) erst beim nächsten Lesen.
  - Die Fälle mit dem Namen `trust-exemption`, die 35 an 32 gab.
- **Auslöser für `resume`:** Grants werden je Ordner beim Öffnen erneuert (`environmentOpened`), nicht mehr alle beim Start der App. Das folgt aus dem Start beim ersten Gebrauch (19).

## Comments
