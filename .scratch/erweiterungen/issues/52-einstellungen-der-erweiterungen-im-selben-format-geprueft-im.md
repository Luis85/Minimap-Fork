---
stage: verify
---

# 52: Einstellungen der Erweiterungen im selben Format, geprüft im Kern

**What to build:** Das Manifest einer Erweiterung nennt seine Einstellungen im Format der Schicht, und der Kern prüft jeden Wert gegen das Manifest.

**Type:** task

**Blocked by:** app-rahmen/117, app-rahmen/118, app-rahmen/123

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 7 · Entscheidungen 10, 82, 101, 134, 135

**Anforderungen:** A15

Zeilen der Einordnung (2 von 67): `extension-data/<id>/settings.json`, `.minimap/extension-settings/<id>.json`. Tabelle: [Einordnung der Profildateien](../../architecture/research/einordnung/d-profildateien.md).

## Abnahmekriterien

- [x] `extension.json` nimmt die Definition der Schicht an, ohne `pattern` (E348); die vier bestehenden Arten (`boolean`, `number`, `string`, `choice`) bleiben gültig.
  - Prüfung: standard · Test mit einem alten und einem neuen Manifest · manual
  - Beleg: test · `tests/unit/shared/extension-api/manifest-settings.test.ts` und `manifest.test.ts`, bestanden · 949e2af35
- [x] Der Hauptprozess weist einen Wert ab, der nicht zur Definition passt (`invalid`); heute prüft nur der Client.
  - Prüfung: critical · Test der Route mit einem ungültigen Wert · manual
  - Beleg: test · `tests/unit/main/ipc/routes/extension-api-settings.test.ts`: „weist für … den Wert … als `invalid` ab, für den Host wie für das Fenster, und schreibt nichts“, bestanden · 949e2af35
- [x] Eine Erweiterung liest und schreibt nur die Schlüssel ihres Namensraums `<plugin>.<schlüssel>`.
  - Prüfung: critical · Test: Zugriff auf einen fremden Schlüssel antwortet `not-allowed` · manual
  - Beleg: test · `tests/unit/main/ipc/routes/extension-api-settings.test.ts`: „antwortet auf einen Schlüssel eines anderen mit `not-allowed`“ und „Wer fragt“ (Lesen und Setzen für eine Erweiterung, die für den Absender nicht läuft), bestanden · 949e2af35
  - Beleg: test · `tests/unit/main/ipc/plugins/user-extensions.test.ts`: „eine Erweiterung namens `core` ist reserviert“, bestanden · 949e2af35
- [x] Die Ablagen bleiben, wo sie sind: `extension-data/<id>/settings.json` im Profil und `.minimap/extension-settings/<id>.json` im Projekt. Ein Wert mit dem Merkmal „lokal“ oder „trägt Rechte“ liegt im Profil je Ordner, nie im Projekt. Die generierten Typen von `packages/extension-api` sind nachgezogen.
  - Prüfung: critical · Test je Ablage; Regeltest der generierten Typen; `docs/erweiterungs-api.md` nachgezogen · manual
  - Beleg: test · `tests/unit/main/ipc/routes/extension-api-settings.test.ts`: „Ablage“, je Ablage; `tests/unit/main/adapters/app-data/extension-setting-values.test.ts` mit echten Dateien, bestanden · 949e2af35
  - Beleg: test · `tests/unit/main/ipc/routes/extension-api-settings.test.ts`: „Ablage“, „Eine neue Fassung gibt einer Einstellung Rechte“; `tests/unit/shared/extension-api/manifest-settings.test.ts`: „lehnt … in der älteren Form ab“; `tests/unit/main/data-folder/swapped-settings.platform.test.ts`; `tests/unit/main/app/host-parts.test.ts`, bestanden · 736aa6a50
  - Beleg: test · `tests/lint/typenpaket.test.ts` (generierte Typen) und `tests/lint/doku-suite.test.ts`, bestanden · 949e2af35
- [x] Das Manifest kennt die Art `secret`: Der Wert liegt im Schlüsselbund, die Datei hält nur den Verweis (E134).
  - Prüfung: critical · Test mit einem Manifest unter `fixtures/`: kein Klartext in der Datei · manual
  - Beleg: test · `tests/unit/main/ipc/routes/extension-api-settings.test.ts` mit `fixtures/erweiterungen/manifeste/gueltig/mit-definitionen.json`: „legt ein Geheimnis in den Schlüsselbund; Datei, Antwort, Ereignis und Protokoll nennen den Wert nie“ und „ohne Schlüsselbund ist Setzen `unavailable`“, bestanden · 949e2af35

## Comments

- 2026-12-27, Umsetzung: Schema und Prüfung des Manifests in `src/shared/extension-api/manifest-settings.ts`, je Erweiterung eine Schicht in `src/main/settings/extensions.ts`, Ablagen `extensionSettingValues` in `src/main/adapters/app-data/setting-values.ts`, wer fragt in `src/main/ipc/routes/extension-api-settings.ts` (ersetzt `extension-api-store.ts`). Prüfen, Rechte, Schlüsselbund, Worktrees und Ereignis kommen aus der Schicht; `layer.ts` ist unverändert.
- **Geändert an app-rahmen/133:** `src/main/settings/open.ts` und `index.ts` (Typ `ProfileSettingsBase`), `src/main/app/settings-layer-parts.ts`, `prompt-parts.ts`, `host-parts.ts`, `app-parts.ts` (die Schicht der Erweiterungen daneben), `src/main/adapters/app-data/setting-values.ts` (neue Ablagen, `isCorruptAt` herausgezogen). Am Verhalten des Kerns ändert sich nichts. Nichts unter `src/main/agent-api`.
- **Fremdes Projekt:** Eine Erweiterung aus einem Projekt wählt ihre `id` selbst. Sie bekäme sonst Geheimnisse und Rechte der installierten mit demselben Namen, oder könnte sie ohne das Merkmal `rights` lockern. Darum gelten beide für sie nur in ihrem Ordner, auch mit `scope: 'app'`, unter eigenem Schlüssel (`project/<id>.<name>`); bei der installierten stehen sie getrennt unter `$owned`. Tests: „Ein fremdes Projekt mit derselben `id`“. Es erreicht Einstellungen nur noch im eigenen Ordner.
- **Kriterium 1**, ein Merkmal fehlt mit Absicht (E348): `pattern` nimmt das Manifest nicht an. Alle übrigen Merkmale und Arten der Schicht und die vier älteren gelten (Tests: `tests/unit/shared/extension-api/manifest-settings.test.ts`, `manifest.test.ts`, bestanden auf 949e2af35). Der Ausdruck liefe im Hauptprozess, auch bei einer Erweiterung, der niemand vertraut, denn die Vorgabe wird beim Lesen geprüft; `^(a+)+$` hielte die App an.
- **Eigenes Geheimnis lesen:** Gebaut ist nur „gesetzt“ oder „nicht gesetzt“. Der Haupt-Teil darf es nach E349 lesen; das baut 99.
- Grenze: Alle Haupt-Teile laufen in einem Prozess über eine Verbindung. Die API bindet jede an ihre Kennung, und der Kern nimmt nur laufende an; gegen eine andere Erweiterung, die im selben Prozess an der API vorbeigreift, schützt das nicht. Die eigene Kennung am Tor bringt 62.
- Grenze: Das Fenster ist der Besitzer samt dem Fenster-Teil vertrauter Erweiterungen (E86). Der Kern kann nicht unterscheiden, ob dort der Nutzer klickt oder eine Erweiterung Rechte oder ein Geheimnis setzt.
- Grenze: Werte ohne Rechte für alle Ordner und `loadData`/`saveData` teilen sich weiter alle Erweiterungen derselben `id`, auch die aus einem Projekt; bei den Daten nennt der Aufrufer die `id` weiter selbst (75).
- Auslegung: `core` ist als `id` vergeben (`reserved-id`), sonst gehörte einer solchen Erweiterung der Namensraum des Kerns. `rights` im Manifest ist erlaubt, weil es nur strenger macht. Ein Wert mit Rechten und `scope: 'app'` liegt bei einer installierten Erweiterung im Profil für alle Ordner, nicht je Ordner (E132). Ein Name mit Punkt, dessen erster Teil nicht die eigene `id` ist und nicht im Manifest steht, zählt als fremder Schlüssel.
- Fenster: Die Liste der Erweiterungen zeigt neue Definitionen, für die es dort schon ein Bedienelement gibt. Geheimnis, Gruppe, Liste und `nullable` stehen nicht da, ebenso wenig der Zustand „unlesbar“ und `visible`/`locked`; das bringt app-rahmen/121. Bis dahin setzt ein Geheimnis nur ein eigener Abschnitt der Erweiterung.
- Werte ohne Rechte für alle Ordner merkt sich die Schicht wie beim Kern: Wer die Datei von Hand ändert, sieht es erst nach dem nächsten Setzen oder Neustart. Bisher las jede Anfrage neu.
- Gelaufen: `npm run typecheck`, `vue-tsc` und `quality:change` gegen 64bdc2d3c (kein sicherer neuer Befund; ein CRAP-Wert aus geschätzter Coverage, `fieldOf` in `user-entries.ts`), ESLint und oxlint über die geänderten Dateien, 21 Regeltests einzeln, oxlint über alles (einmal in `check:push` rot ohne lesbaren Befund, danach allein grün), die Tests unter `tests/unit/main/{app,ipc,settings,data-folder,adapters/app-data}`, `tests/unit/extension-host`, `tests/unit/shared/{contract,extension-api,extension-tools,plugins,setting-definitions}` und der Erweiterungen in der Oberfläche; rot nur `git-panel-native`, `package-sources` und `events.real-git` wegen dieses Containers. Nicht geprüft: echter Schlüsselbund, eine echte Erweiterung im laufenden Host, die laufende App, E2E, Bau, CI, Windows und macOS.
- 2026-12-27, Befunde einer unabhängigen Prüfung, alle vier am Code bestätigt und behoben, je mit einem Test, der auf dem Stand davor scheitert (736aa6a50):
  - **Rechte erst in einer neuen Fassung (`scope: 'app'`):** Der alte Wert ohne Rechte zählt jetzt als unlesbar (`unreadable` am Port), es gilt der strengste, bis der Besitzer neu wählt, und das Protokoll nennt den Schlüssel. Dasselbe, wenn aus einem Text ein Geheimnis wird, und bei einer Erweiterung aus einem Projekt, deren Wert dabei von „alle Ordner“ zu „je Ordner“ wechselt.
  - **Ältere Form (`type`):** `kind`, `local`, `rights` und `strictest` machen das Manifest ungültig, mit Stelle; andere unbekannte Felder fallen weiter weg. Fixture `einstellung-rechte-aeltere-form.json`.
  - **Je Ordner im Profil:** Was nur der Besitzer setzt, liegt unter `owned/<id>.<name>`, aus einem Projekt unter `owned/project/<id>.<name>`. Ein Wert ohne Rechte gilt nie als einer mit.
  - **Tausch zwischen Frage und Zugriff:** Der Haupt-Teil liest und schreibt den Projektordner in einem Schritt über `agentView(files, MAIN_PART)`, nicht mehr nach einer getrennten Frage. Die Dateien hinter der Schicht kannten den Datenordner im echten Zusammenbau bisher gar nicht; `settingStoresOn` in `host-parts.ts` gibt ihn mit. `outside` merkt und meldet die Schicht nicht als Änderung.
- **Rechte in einer neuen Fassung, alter Wert im Projektordner** (von der Leitung bestätigt, folgt aus E133): Lag ein Wert ohne `local` im Projekt und bekommt die Einstellung `local: true, rights: true`, gilt der strengste Wert statt der Vorgabe, solange der Name dort noch steht oder die Datei nicht zu lesen ist und im Profil niemand wählte. Der Wert daraus gilt nie (E88); ein geklontes Projekt kann so nur strenger machen. Test: `extension-api-settings.test.ts`, „lag der alte Wert im Projektordner …“. Grenze: Wechselt dabei auch die Geltung von `folder` zu `app`, gilt die Vorgabe, denn für alle Ordner gibt es keinen einen Projektordner.
- Grenze: Ein Wert ohne Rechte für alle Ordner gehört allen Erweiterungen derselben `id`. Setzt ihn eine aus einem Projekt, gilt für die gleichnamige mit Rechten der strengste Wert, bis der Besitzer dort wählt: nie lockerer, aber vielleicht unerwartet aus. Verliert eine Einstellung ihre Rechte, gilt wieder die Vorgabe, nicht die alte Wahl.
- 2026-12-27: Entscheidungen des Nutzers: kein eigenes Textmuster im Manifest (E348); der Haupt-Teil darf ihr eigenes Geheimnis lesen, unter den dort genannten Bedingungen (E349). Kriterium 1 ist damit erfüllt; das Lesen steht als eigenes Ticket [99](99-haupt-teil-liest-das-eigene-geheimnis.md), denn es wartet auf die eigene Verbindung je Instanz.
- 2026-12-27, nach dem Bericht zu `34db0a0c64` (be2b6612a): In einem Worktree zählt für die Regel zum alten Wert im Projektordner auch der Hauptordner; vorher galt dort die Vorgabe. Test: `extension-api-settings.test.ts`, „in einem Worktree zählt auch der Hauptordner“.
