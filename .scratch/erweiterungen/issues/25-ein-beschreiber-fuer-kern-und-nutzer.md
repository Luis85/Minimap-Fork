---
stage: backlog
---
# 25: Ein Beschreiber für Kern- und Nutzer-Erweiterungen

**What to build:** Kern- und Nutzer-Erweiterungen gehen durch dieselbe Beschreibung (`Plugin`), dieselbe Liste, denselben Schalter und denselben Store der Behälter. Ein Manifest wird mit `manifestToPlugin` zu einem `Plugin` mit `origin: 'user'`. Der Zweig `origin: 'user'` in `definePlugin`, den heute nur Tests nutzen, wird so der Weg der Nutzer-Erweiterungen. Abgespalten aus dem Review der Erweiterungs-Architektur vom 18. Dezember 2026 (Befund 1, Widerspruch zu Q1 und Q8).

**Type:** task

**Blocked by:** 23

**Status:** needs-triage

Plan: [spec.md](../spec.md) (Q1, Q8, Q10, Q11, Q16, Q19, Q24), [Architektur](../specs/architektur.md) §2 (letzter Absatz: „`extension.json` trägt die Daten von `definePlugin`“), `src/shared/plugins/define.ts`, `src/shared/plugins/registry.ts`, `src/shared/plugins/order.ts`, `src/shared/extension-api/manifest.ts`, `src/renderer/src/stores/user-extensions.ts`, `src/renderer/src/extensions/user-entries.ts`, `src/renderer/src/stores/plugin-slots.ts`.

## Entscheidungen

Vorschläge aus dem Review vom 18. Dezember 2026, offen zur Abnahme durch den Nutzer; nichts davon ist schon entschieden. Befunde am Code tragen Pfad und Zeile.

1. Befund am Code: Es gibt zwei Systeme.
   - Kern: `definePlugin` (`src/shared/plugins/define.ts:167`), `defineMainPlugin` mit `parts` (`src/main/ipc/plugins/define.ts:79`), `defineRendererPlugin` (`src/renderer/src/plugins/define.ts:102`) mit 12 Behältern im Store `plugin-slots` (`PluginSlots`, `src/renderer/src/frame/plugin-slots.ts:31-53`), dazu Seiten und Befehle des Fensters.
   - Nutzer: `extension.json` (`ExtensionManifest`), `ExtensionModule` und `ExtensionApi` (`src/shared/extension-api/api.ts`) mit Seiten und Befehlen. Die Befehle erscheinen nur in der Suche (`actions`, `user-extensions.ts:234-252`).
   - `origin: 'user'` mit `nameIn`/`NameIn` und der Prüfung `ext.<id>.` in `checkPlugin` (`define.ts:189-215`) nutzen nur Tests: `tests/unit/shared/plugins/registry.test.ts:56`, `ribbon-areas.test.ts:61`, `tests/unit/renderer/src/plugins/slots.node.test.ts:68`.
   - Die Regel für Namen steht doppelt: `nameIn` im Kern, von Hand `${id}.${name}` und `split('.')` im Store (`user-extensions.ts:220, 226, 241, 246`).
   - Der Schalter steht schon in einer Einstellung für beide (`disabledPlugins`), die Zustände aber getrennt: `usePluginStates` für den Kern, `userRunning` für Nutzer.
2. Der Beschreiber ist `Plugin` aus `src/shared/plugins/define.ts`. Statische Typen (Register, `PagesOf`, `Disjoint`) gelten weiter nur für `corePlugins`; Nutzer-Erweiterungen kommen zur Laufzeit dazu, mit `Plugin` als breitem Typ und der Prüfung `plugin-duplicate` beim Laden.
3. `manifestToPlugin(manifest)` ist eine reine Funktion ohne Node und Vue. Sie bildet ab:
   - `contributes.pages` auf `pages`;
   - `settings` (`SettingSpec`) auf Valibot-Schemas mit `settingSchemaOf`;
   - `uses` auf `uses`, `messages` auf den eigenen Katalog;
   - `contract` auf `{}`: Den Vertrag `ext.<id>.*` bringt weiter das Bündel (`ExtensionModule.contract`, erweiterungen/12), und `checkPlugin` prüft seine Kanäle beim Start des Haupt-Teils.
4. Frage: Worauf bildet `contributes.commands` ab? `PluginMenuCommand` verlangt `menu` und `section` (`src/shared/plugins/define.ts:30-31`), und `menuCommandsOf` füllt das App-Menü. Befehle im Manifest haben nur `title` und stehen heute nur in der Suche.
   - (a) auf `uiCommands` (`PluginUiCommand`, `define.ts:49-56`: Titel, optional Kürzel und Platz in der Übersicht, kein Menü); die Suche liest sie von dort;
   - (b) auf `menuCommands`, mit `menu` und `section` optional; ohne `menu` kein Eintrag im App-Menü;
   - (c) auf eine dritte Art nur für die Suche.
   Empfehlung: (a). Für Nutzer bleibt alles, wie es war, und [28](28-befehle-menue-kuerzel-und-statuswort-fuer-nutzer-erweiterungen.md) braucht für Menü und Kürzel dann nur Felder im Manifest: Mit `menu` wird ein Befehl zu `menuCommands`, sonst bleibt er in `uiCommands`.
5. Frage: Wie wird der Katalog einer Nutzer-Erweiterung zu `messages: { de, en }`? `PluginSpec` verlangt beide Sprachen, das Manifest nur `en` (Q19).
   - (a) `de` fällt Text für Text auf `en` zurück, und jeder Text trägt seine Sprache für `lang` (wie heute `localized`, `src/renderer/src/extensions/extension-view.ts`);
   - (b) `PluginSpec` erlaubt für `origin: 'user'` ein fehlendes `de`.
   Empfehlung: (a). Die Ableitungen bleiben gleich, und Q19 hält.
6. Was 25 nicht baut: neue Behälter für Nutzer (Ribbon, Seitenleiste, Statuswort, eigener Abschnitt, Menü, Kürzel). Die kommen in [28](28-befehle-menue-kuerzel-und-statuswort-fuer-nutzer-erweiterungen.md) und [29](29-ribbon-seitenleiste-und-einstellungsabschnitt-fuer-nutzer-erweiterungen.md). Inhaltsarten kommen in [24](24-inhaltsarten-fuer-nutzer-erweiterungen.md). 25 schafft den einen Weg, über den sie kommen.

## Abnahmekriterien

- [ ] `manifestToPlugin` macht aus jedem gültigen Manifest ein `Plugin` mit `origin: 'user'`, das `checkPlugin` besteht; Befehle (nach Entscheidung 4), Seiten, Einstellungen, `uses` und Katalog stimmen mit dem Manifest überein. Prüfweg: Unit-Test `tests/unit/shared/plugins/manifest-to-plugin.test.ts` mit den Manifesten aus `fixtures/erweiterungen/`.
- [ ] Ein Laufzeit-Register hält Kern- und Nutzer-Erweiterungen in einer Liste und leitet Zustände (`switchedOrder`), Befehle, Seiten und Einstellungen für beide mit denselben Funktionen aus `registry.ts` ab. Trägt eine Nutzer-Erweiterung einen Namen (Befehl, Seite, Einstellung, Bereich), den schon der Kern oder eine andere Erweiterung trägt, ist das ein Ergebnis, kein Wurf: Nur diese Erweiterung steht als fehlgeschlagen mit einem Grund aus `FAILURE_REASONS` (`src/shared/plugins/failure.ts`, neuer Grund `name-conflict`), die übrigen laufen. Die Kern-Liste darf beim Laden weiter werfen (`plugin-duplicate`): Dort ist eine Kollision ein Programmierfehler, den Typprüfung und Tests finden. `userRunning` und die getrennte Rechnung in `usePluginStates` gibt es nicht mehr. Prüfweg: Grep nach `userRunning` in `src/` ohne Treffer; Unit-Test für eine Nutzer-Erweiterung, die eine Kern-Erweiterung in `uses` nennt und als „braucht X“ steht, wenn diese aus ist; Unit-Test mit einer Nutzer-Erweiterung, deren Name schon im Register steht, und einer zweiten ohne Kollision: die erste steht mit `name-conflict`, die zweite läuft, nichts wirft.
- [ ] `<id>.<name>` entsteht nur in `nameIn`; der Store der Nutzer-Erweiterungen baut und zerlegt keine Namen von Hand. Prüfweg: Grep nach `` `${id}.${ `` und `split('.')` in `src/renderer/src/stores/user-extensions.ts` ohne Treffer.
- [ ] Die Tests mit `origin: 'user'` in `registry.test.ts`, `ribbon-areas.test.ts` und `slots.node.test.ts` bauen ihre Probe über `manifestToPlugin` statt über `definePlugin`. Das gilt auch für `registry.test.ts:155` (`{ ...settingTwin, origin: 'user' }`): Die Probe kommt aus einem Manifest, und der Schlüssel heißt weiter `other.autoSave`. `definePlugin` nimmt kein `origin` mehr an. Prüfweg: Grep nach `origin: 'user'` in `src/shared/plugins/define.ts` (außer im Typ `PluginOrigin`) und in den drei Tests ohne Treffer; Typtest mit `@ts-expect-error` für `definePlugin({ …, origin: 'user' })`; `registry.test.ts` erwartet weiter `other.autoSave`.
- [ ] Der Store `plugin-slots` nimmt Teile von Nutzer-Erweiterungen in derselben Form wie die des Kerns (`slotsByPlugin`) und folgt für beide demselben Schalter. Prüfweg: Unit-Test im Projekt `renderer-node` mit einer Probe-Erweiterung je Herkunft, die an- und abgeschaltet wird.
- [ ] Für Nutzer bleibt alles, wie es war: Befehle und Seiten in der Suche mit denselben Titeln und IDs, Liste der Erweiterungen, Einstellungen, Vertrauensfrage, abgesicherter Start. Prüfweg: die bestehenden Tests unter `tests/unit/renderer/src/extensions/` und `tests/unit/renderer/src/stores/` grün, ohne geänderte `expect`-Zeile (`git diff -G expect` auf diese Ordner leer); `node tests/e2e/run.mjs --affected` grün.
- [ ] `GLOSSARY.md` (Einträge **Erweiterung** und **Kern-Erweiterung**), `docs/howto/neue-kern-erweiterung.md` §Regeln „Namen“, `docs/architecture.md` und `docs/breaking-changes.md` beschreiben den einen Beschreiber. Prüfweg: Grep nach `manifestToPlugin` in allen vier.

## Comments
