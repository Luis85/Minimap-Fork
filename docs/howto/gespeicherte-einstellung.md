# Gespeicherte Einstellung

Einstellungen der App liegen in `userData/settings.json`, ein Schlüssel je Einstellung; 22 ohne Rechte (app-rahmen/120) und zehn mit Rechten (app-rahmen/133, agenten-zugriff/73) liegen in der Einstellungsschicht ([unten](#definition-für-die-einstellungsschicht)), für Fenster und Fachmodule unter demselben Namen. Welche es gibt, mit Schema und Vorgabe, sagt eine Liste: `SETTINGS` in `src/shared/settings.ts` (app-rahmen/50). Daraus entstehen der Typ, das Lesen mit Vorgaben, der Vertrag (`src/shared/contract/settings.ts`: `all`, `set`, `changed`) und die Vorgaben der Fake-API. Die einzige Tür dorthin ist `createSettings` in `src/main/settings/settings.ts`; die Oberfläche hält einen Spiegel im Store `src/renderer/src/stores/settings.ts`. Die Oberfläche merkt sich nichts selbst (kein `localStorage`, `tests/lint/speicher-der-oberflaeche.test.ts`).

Gelesen wird nach dem Muster aus 2.12: Ein Wert, der nicht zum Schema passt, gilt als Vorgabe und steht im Protokoll (`settings.invalid` mit dem Schlüssel); aus Listen und Objekten je Ordner fallen nur die fremden Einträge. Schlüssel sind stabil: Wer einen umbenennt, bricht gespeicherte Dateien ([breaking-changes.md](../breaking-changes.md)).

Beispiele: `workflowLayout` (Board oder Liste, nur die Oberfläche), `sidebarCollapsed` (Oberfläche und Häkchen im Menü), `language` (nur Hauptprozess, in der Schicht).

Gehört die Einstellung zu einer Kern-Erweiterung, steht ihr Schema in deren Daten (`settings` in `definePlugin`) statt in `SETTINGS`; der Schlüssel bleibt derselbe: Rezept [Neue Kern-Erweiterung](neue-kern-erweiterung.md) (erweiterungen/03).

Was jemandem ein Recht erteilt (Freigaben, Auslöser, Automationen, Tokens), ist keine Einstellung, sondern ein Register von Erteilungen mit eigenen Regeln: siehe „Register von Erteilungen“ in [architecture.md](../architecture.md) (app-rahmen/143).

Künftig führt die Einstellungsschicht alle Einstellungen aus Definitionen ([unten](#definition-für-die-einstellungsschicht)). Eine neue Einstellung des Kerns für alle Ordner und ohne Rechte bekommt zusätzlich zum Weg hier eine Definition und einen [Schritt des Umzugs](#umzug-alter-schlüssel); der verbindet ihren Namen mit dem in der Schicht. Alles andere geht vorerst nur den Weg hier, bis das Ticket seiner Gruppe es umzieht (app-rahmen/134 bis 140).

## Dateien in dieser Reihenfolge

1. Eintrag in `SETTINGS` (`src/shared/settings.ts`): Schlüssel, Schema mit Grenzen und Vorgabe, `v.optional(schema, vorgabe)`; eine Liste oder ein Objekt als Vorgabe als Funktion (`() => ({})`). Kein `v.transform`: Das Schema prüft auch die Eingabe über den Vertrag und geht ins Manifest.
2. Wer sie nutzt:
   - in der Oberfläche: `useSettingsStore()` lesen (`settings.values.<schlüssel>`) und setzen (`settings.set('<schlüssel>', wert)`), im Store des Bereichs oder in der Komponente; der Store folgt den Einstellungen schon für das ganze Fenster (`useFollowers` in `App.vue`), kein eigener Aufruf. Ein anderes Fenster sieht die Änderung über `settings.changed` von selbst.
   - im Hauptprozess: `settings.get('<schlüssel>')` und `settings.set(…)` über das Objekt aus dem Zusammenbau (`Settings` aus `src/main/settings/index.ts`); `onSet` hört jedes Setzen (Vorbild das Häkchen „Ansicht → Seitenleiste“ in `src/main/menu/menu.ts`).

Dateien ohne Tests: 2 (Liste und ein Nutzer), 3, wenn Oberfläche und Hauptprozess sie brauchen oder der Store des Bereichs sie für eine Komponente aufbereitet. Kein Vertrag, keine Route, kein Zusammenbau, keine Einstiegsdatei. Vor app-rahmen/50 waren es 8 (Vertrag, Modul im Hauptprozess, dessen Einstiegsdatei, Zusammenbau, `RouteDependencies`, Route, Store, Komponente), 9 mit Normalform in `src/shared`.

Ein Wert, der zum Repo gehört, steht nicht hier, sondern im Ordner `.minimap` der Umgebung (Vorbild `src/main/workflow/repo-config.ts`). Werte je Umgebung, die mehr als eine Wahl sind (Konfiguration des Boards, Anordnung der Felder, Auswahl für neue Sessions), haben eigene Dateien der App (`APP_FILES` in `src/main/ports/app-data.ts`).

## Tests

- Liste: `tests/unit/shared/settings.test.ts` (Vorgaben); die Vorgabe jedes Schlüssels besteht den Vertrag von selbst (`tests/unit/shared/contract/settings.test.ts`).
- Lesen einer Datei des heutigen Stands: `fixtures/app-settings/settings-2026-12.json` in `tests/unit/main/settings/settings.test.ts`. Ein neuer Schlüssel kommt nicht in diese Datei; sie zeigt, was eine alte Datei enthält.
- Nutzer: Store des Bereichs mit der Fake-API (`api.settings.all` antwortet ohne Vorgabe des Tests mit den Vorgaben; `api.emit('settings.changed', { key, value })`; `api.settings.set` zählen).

## Definition für die Einstellungsschicht

Eine Definition (app-rahmen/117) beschreibt eine Einstellung als reine Daten; Typ und Schema des Werts entstehen daraus. Das Format steht in `src/shared/setting-definitions/definition.ts`, die Liste des Kerns in `src/shared/setting-definitions/core.ts`:

```ts
export const coreSettings = defineSettings({
  'core.closeButton': {
    kind: 'choice',
    scope: 'app',
    default: 'tray',
    options: [
      { value: 'tray', title: 'settingsPage.closeChoices.tray' },
      { value: 'quit', title: 'settingsPage.closeChoices.quit' }
    ],
    title: 'settingsPage.closeWindow'
  }
})
```

- **Schlüssel:** `<besitzer>.<name>`; der Kern heißt `core`, eine Erweiterung wie ihre `id`. Eine Nutzer-Erweiterung nennt ihre Definitionen im Manifest; was dort anders ist, steht in der [Erweiterungs-API](../erweiterungs-api.md#einstellungen-im-manifest-erweiterungen52), die Prüfung in `src/shared/extension-api/manifest-settings.ts`. Ein neues Merkmal einer Art kommt auch dort in die Tabelle.
- **Arten:** `toggle`, `text`, `multiline`, `number`, `slider`, `choice`, `file`, `folder`, `color`, `secret`; dazu `group` und `page` (mehrere Felder als ein Wert, `page` auf einer Unterseite) und `list` (mit `keys` ein Objekt mit Namen; `constructor`, `prototype` und `__proto__` sind keine). `nullable: true` erlaubt `null` für „nichts gewählt“; `other` an einer Auswahl erlaubt Werte neben ihren Worten.
- **Geltung:** `scope: 'app'` liegt im Profil, `scope: 'folder'` im Projektordner und ist geteilt, `scope: 'folder', local: true` im Profil je Ordner.
- **Rechte:** `rights: true` verlangt `strictest`, den Wert, der gilt, wenn der gespeicherte unlesbar ist. Einen solchen Wert setzt nur der Besitzer, und er liegt nie im Projektordner. Rechte trägt immer die ganze Einstellung, nie ein Feld einer Gruppe oder ein Eintrag einer Liste. Mehr unter [Einstellung, die Rechte trägt](#einstellung-die-rechte-trägt).
- **Texte:** `title`, `keywords` und `description` sind Wege in den Katalog (`'settingsPage.closeWindow'`). Die Beschreibung zeigt das Fenster nicht.
- **Bedingungen:** `visible: { when: { key, equals } }` und `locked: { when: { key, equals } }`; Funktionen lässt der Typ nicht zu.
- **Merkmale:** Jede Art kennt nur ihre eigenen, in jeder Tiefe; `max` an einem Schalter oder `rights` an einem Feld übersetzt nicht. Für Daten am Typ vorbei prüft es `strayFields` (`tests/support/setting-fields.ts`); ein neues Merkmal kommt auch dort in die Tabelle.

Die Schicht `createSettingsLayer` (`src/main/settings/layer.ts`, app-rahmen/118) liest und schreibt danach:

- `get(key, folder?)` gibt den geltenden Wert mit Herkunft (`stored`, `default`, `strictest`) oder einen Grund; `current(key)` gibt ihn dem Kern ohne Warten, für alles, was im Profil liegt.
- `set(key, value, { caller, folder })` antwortet mit dem Wert oder `unknown-key`, `invalid`, `not-allowed`, `failed`, bei einem Geheimnis auch `unavailable`.
- `assign(key, value)` setzt ohne Warten, nur für den Kern und nur ohne Rechte; darüber schreibt `createSettings`.
- Jede Änderung ist das Ereignis `setting.changed` im [Ereigniskatalog](../ereignisse.md), ohne Wert; `watch(listener)` hört es im Hauptprozess. Las hier jemand zuvor etwas anderes, als die Datei beim `set` sagt (sie war nicht lesbar oder ein anderer schrieb sie), kommt es auch beim Setzen des gespeicherten Werts und wenn das Schreiben scheitert.
- Liest die Schicht eine Ablage neu, meldet sie jeden Schlüssel darin, den sie zuletzt anders herausgab, je einmal. Werte mit Rechten, je Ordner und im Projekt liest sie bei jedem `get` und `current` neu, `set` immer. Nur Werte für alle Ordner ohne Rechte gelten aus dem Speicher, bis etwas neu liest. Von selbst beobachtet sie die Dateien nicht.
- Schreiben zwei Prozesse zugleich ins Profil, wartet der zweite bis zu 2,5 s auf die Sperre und bekommt sonst `failed`.

### Umzug alter Schlüssel

`MOVES` in `src/main/settings/moves.ts` (app-rahmen/120) nennt Schritte, je Gruppe von Schlüsseln einen: `{ version, keys: { <alter Schlüssel>: 'core.<name>' } }`. Jeder läuft einmal je Profil, beim Start vor dem ersten Lesen, und unabhängig von den übrigen. Die Schicht schreibt ihn mit `move`, nie mit `set` (E325): nur fehlende Werte, nichts in eine unlesbare Datei oder eine, die eine kaputte ersetzt. Einen Schlüssel der Art `secret` nimmt er nicht; dafür gibt es `moveToSecretStore`. Scheitert er, gelten die alten Werte weiter, und der nächste Start versucht es wieder. Das gilt nur, solange die neue Datei selbst sagt, dass der Schritt noch nicht lief: Ist sie unlesbar oder ersetzt sie eine kaputte (`stateOf` antwortet `unknown`), bleiben die alten Werte draußen, denn der Nutzer hat seither vielleicht etwas widerrufen (`src/main/settings/carried.ts`).

Ein weiterer Schritt:

1. Die Definitionen in `core.ts`, mit denselben Grenzen und derselben Vorgabe wie in `SETTINGS`; der Eintrag dort bleibt für den Vertrag der Fenster. Beide vergleicht `tests/unit/shared/setting-definitions/core.test.ts`: die Schlüssel dort ergänzen.
2. Der Schritt am Ende von `MOVES`, mit der nächsten Fassung. Einen ausgelieferten nie ändern: Wo er lief, liefe er nicht noch einmal.
3. Ein Eintrag in [breaking-changes.md](../breaking-changes.md). Die alte Datei bleibt liegen, mit einer Kopie der Werte des Schritts in `settings-before-<fassung>.json`; eine ältere App sieht dort die Werte von vor dem Umzug.

Weitere Formen eines Schritts (app-rahmen/133):

- **Je Ordner:** `target: 'folders'`. Der alte Wert ist ein Objekt je Ordner, jeder Eintrag zieht nach `folder-settings.json`. Diese Datei führt ihre eigenen Schritte. Fachmodule sehen weiter das Objekt je Ordner (`src/main/settings/layered-store.ts`).
- **Aus mehreren Schlüsseln:** `from: { <alter Schlüssel>: (alt) => wert }`, Vorbild `disabledPlugins`. Im Zweifel die engere Lesart.
- **Mit Rechten:** Der Schritt sperrt von selbst. Lässt sich `settings.json` nicht lesen, oder trat sie an die Stelle einer kaputten, gilt für fehlende Werte der strengste (`withhold`). War sie beim Start nur gesperrt, läuft der Umzug nach, sobald sie es nicht mehr ist; bis dahin nimmt Minimap keine neue Wahl an.
- **Mit Geheimnissen in einer Liste:** Vorbild `src/main/settings/server-lists.ts`, mit eigenen Fassungen (4 und 5) neben `MOVES`. Die ganze Liste bleibt an der alten Stelle, bis alle Werte im Schlüsselbund liegen. Zieht ein Eintrag von einer Liste in eine andere, zuerst die schreiben, die ihn bekommt, und einen Wert erst aus dem Schlüsselbund nehmen, wenn alles geschrieben und jede Liste lesbar ist. Kommt nur ein Teil der Verweise an, meldet `adopt` die übrigen als `left`: Nur deren Werte verlassen den Schlüsselbund wieder.
- **Schickt das Fenster das Ganze zurück** (eine Liste oder die Namen eines Ordners), zählt, was es zuletzt zu sehen bekam (`shown` in `src/main/settings/settings.ts`). Was dort fehlte, bleibt gespeichert.

Gab es die Einstellung in `settings.json` nie, braucht sie keinen Schritt: Ihr Name steht in `NEW_KEYS` daneben (agenten-zugriff/73). Ein Schritt mit Rechten hielte sie sonst für unlesbar, sobald die alte Datei es ist.

`MOVES` kennt nur Quellen in `settings.json`; andere Dateien brauchen eine Erweiterung (app-rahmen/137 bis 140). Was Rechte trägt, nimmt `createSettings` vom Kern nicht an: `set` lässt es, `assign` antwortet mit `not-allowed`. Vom Fenster kommt es über `fromWindow`, ein Zugriff vom Tor über `setAtGate`.

### Geheimnis

Ein API-Schlüssel oder Token ist eine Definition der Art `secret` (app-rahmen/123), ohne Vorgabe und je Ordner immer mit `local: true`:

```ts
'core.exampleKey': { kind: 'secret', scope: 'app', title: 'settingsPage.…' }
```

- `get` antwortet mit `{ secret: 'set' }` oder `{ secret: 'unset' }`, mit `invalid: true`, wenn in der Datei etwas steht, das zu keinem Wert führt, oder die Datei gerade nicht lesbar ist. `set` antwortet ebenso, nie mit dem Wert. Setzen darf nur der Besitzer; `null` entfernt das Geheimnis.
- Den Wert liest nur der Kern, kurz bevor er ihn verwendet: `openSecret(key, folder?)`. `unset` heißt nicht eingerichtet; `failed` und `unavailable` sind Störungen, dann nie ohne Schlüssel weitermachen. Er kommt nie in ein Protokoll, ein Ereignis oder die Antwort einer Tür.
- Der Port ist `SecretStore` (`src/main/ports/secret-store.ts`), der Adapter `sealedSecretStore(data, cipher)` (`src/main/adapters/app-data/secret-store.ts`). Der Zusammenbau gibt ihn der Schicht als `secrets`; ohne ihn ist jedes Setzen `unavailable`, wie unter Linux ohne Anzeige.
- Steht ein Geheimnis bisher im Klartext in einer Datei, zieht es mit `moveToSecretStore` (`src/main/settings/secret-move.ts`) um: Die Stelle nennt ihre `values` und sagt, wie sie Verweise schreibt (`adopt`), schon geschriebene findet (`adopted`) und den Klartext entfernt (`clear`). Scheitert etwas, bleibt der alte Wert unverändert. `clear` entfernt genau `values`, nichts, was inzwischen dazukam. Ein späterer Lauf bringt neue Werte nach; weicht ein Klartext vom abgelegten Wert ab, bleibt er liegen (`plaintext-left`). Das Ergebnis zeigt `SecretMoveState` in der Zeile der Einstellungsseite.

Tests nehmen `memorySecretStore` (`tests/fakes/secret-store.ts`); `break` nimmt den Schlüsselbund weg.

### Einstellung, die Rechte trägt

Rechte trägt, was jemandem Zugang gibt oder etwas ohne Klick startet (E88, E132 im Plan Zielarchitektur). Welche Schlüssel das sind, sagt die Liste `RIGHTS` in `tests/unit/shared/setting-definitions/rights-list.ts`. Eine neue solche Definition (app-rahmen/119):

1. `rights: true` und `strictest`: der Wert, bei dem nichts ohne Klick startet und kein Agent, Client, Server und keine Nutzer-Erweiterung Zugang hat. Die Vorgabe darf eine andere sein. Beschreibt der Wert, was gesperrt ist, ist leer das Offenste: `core.credentialFiles` nennt darum die Vorgabe als strengsten Wert (agenten-zugriff/73).
2. Je Ordner immer mit `local: true`. Ein gleichnamiger Wert unter `.minimap/` wird nie gelesen.
3. Eintrag in `RIGHTS` mit `name` und dem strengsten Wert. Steht ein Schlüssel auf der Liste, scheitert `rights.test.ts` ohne Merkmal, ohne strengsten Wert oder mit einem anderen; trägt eine Definition Rechte und fehlt auf der Liste, scheitert er auch.
4. In der Zeile der Einstellungsseite `SettingRightsState` neben dem Bedienelement, sobald `useSettingsStore().isUnreadable('<schlüssel>', ordner)` ja sagt, mit dem Wort für das, was gilt (`settingsPage.strictest`, etwa „Server aus“).
5. Je Ordner erbt ein Worktree (E324). Gibt es in der Liste ein Wort, das verbietet (`block`, `off`), steht es in `FORBIDDING` (`src/main/settings/worktree-values.ts`): Dann lockert ein eigener Eintrag es nicht.

`set` antwortet jedem außer dem Besitzer mit `not-allowed`, auch dem Kern selbst. Ungültig ist der ganze Wert schon, wenn ein Eintrag nicht passt oder eine Gruppe ein unbekanntes Feld hat; ohne Rechte fiele nur dieser Teil weg. Der strengste Wert gilt, bis der Nutzer neu wählt.

Tests nehmen `memorySettingValues` (`tests/fakes/setting-values.ts`) und die Beispiele in `tests/support/example-settings.ts`.
