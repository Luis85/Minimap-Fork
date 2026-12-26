---
stage: build
---

# 26: Die 15 festen Kern-Erweiterungen anlegen und die Gruppe „Immer an“

**What to build:** Die 15 neuen festen Kern-Erweiterungen stehen als Hülle in den Listen, und Einstellungen › Erweiterungen zeigt alle festen in der eingeklappten Gruppe „Immer an“.

**Type:** task

**Blocked by:** 15

**Status:** ready-for-agent

Plan: [App-Rahmen als reine Hülle](../specs/app-rahmen-als-huelle.md) · Stufe 1 · Entscheidungen 1, 8, 32, 34, 35, 46, 47, 56, 58, 67, 132 bis 136

**Anforderungen:** A4, A6, A21

Abgenommener Clickdummy: [feste-erweiterungen](../prototype/feste-erweiterungen/README.md). Kennungen und Namen stehen im Plan, Abschnitt „Die neuen Kern-Erweiterungen“.

**Geteilte Dateien:** die vier Listen der Erweiterungen (`src/shared/plugins/index.ts`, `src/shared/plugins/contracts.ts`, `src/main/ipc/plugins/index.ts`, `src/renderer/src/plugins/index.ts`) und `scripts/quality/plugin-removal.json`; kein anderes Ticket ändert sie zur selben Zeit.
**Hinweis (Entscheidung 76):** Die Kennungen sind zugleich der Präfix der Operationen ihres Bereichs im Katalog von #369 (`sessions.*`, `board.*`, `settings.*`); Operationen legt dieses Ticket nicht an. erweiterungen/59 aus #369 ersetzt die vier Listen am Ende des Umbaus durch erzeugte Verzeichnisse; nach dem Abgleich werden sie hier neu erzeugt.


## Abnahmekriterien

- [x] `sessions`, `terminal`, `board`, `workflows`, `explorer`, `preview`, `work-contexts`, `settings`, `costs`, `autopilot`, `agent-access`, `project-map`, `outside-import`, `whiteboard` und `accounts` sind als Kern-Erweiterung mit `switch: 'fixed'` angemeldet, mit Namen in beiden Sprachen aus dem Katalog und noch ohne Beiträge.
  - Prüfung: standard · Unit-Test über die Liste der Kern-Erweiterungen · test
  - Beleg: test · tests/unit/shared/plugins/fixed-areas.test.ts; CI-Lauf 51869344142 grün · 97cc94796
- [x] Einstellungen › Erweiterungen zeigt die festen in der Gruppe „Immer an“ mit ihrer Zahl (16 mit Git), eingeklappt, unter den schaltbaren; „Fenster“ und „Einrichtung“ stehen nicht mehr in der Liste.
  - Prüfung: standard · Komponententest; Bild aus `npm run live` gegen den Clickdummy `#eingeklappt` · test
  - Beleg: test · tests/unit/renderer/src/components/extensions/FixedExtensions.test.ts; Bild aus `npm run live` vom Review selbst aufgenommen; CI-Lauf 51869344142 grün · 97cc94796
- [x] Ist eine feste Erweiterung fehlgeschlagen, klappt die Gruppe auf, ihre Überschrift nennt die Zahl („Immer an 16 · 1 fehlgeschlagen“), und die Zeile bleibt in der Gruppe mit Wort und Grund.
  - Prüfung: standard · Komponententest gegen den Clickdummy `#eingeklappt&fehlgeschlagen` · test
  - Beleg: test · tests/unit/renderer/src/components/extensions/FixedExtensions.test.ts, Gruppe mit Fehlschlag; CI-Lauf 51869344142 grün · 97cc94796
- [x] Die Gruppe ist mit der Tastatur bedienbar (Tab zur Überschrift, Enter öffnet), und der Zustand steht als Wort da.
  - Prüfung: standard · Komponententest oder E2E der Tasten · test
  - Beleg: test · tests/e2e/jobs/16-minimap-einstellen/erweiterung-abschalten.e2e.mjs, Tab und Enter an „Immer an“; CI-Lauf 51869344142 grün · 97cc94796
- [ ] Die Probe schließt feste Erweiterungen nicht mehr pauschal aus (`isFixed` in `scripts/lib/plugin-removal-ids.mjs`, sein Test, die Matrix des CI-Jobs „Probe Entfernen“): `--list` nennt die 15 neuen, und die Probe besteht für jede, solange sie nur Hülle ist. Besteht sie für `git` nicht, bleibt `git` mit Grund die einzige Ausnahme (architecture/130).
  - Prüfung: standard · Ausgabe von `--list` im Kommentar; der Job „Probe Entfernen“ am Pull Request ist grün · test
- [x] Gegenüber `main` ist keine `expect(`-Zeile und keine Eingabe eines Falls in bestehenden Tests entfernt oder geändert, in Unit-Tests und E2E, außer für die Gruppe „Immer an“; erlaubt sind Importpfade und Mocks der Listen, dazu die Ausnahmen unten (Entscheidungen 132, 133).
  - Prüfung: standard · `git diff main -- tests` zeigt keine entfernte oder geänderte `expect(`-Zeile oder Eingabe außer den genannten · manual
  - Beleg: befehl · `git diff` der Tests, vom Review gelesen: geändert sind nur die unten genannten Ausnahmen; CI-Lauf 51869344142 grün · 97cc94796
- [x] Die Überschrift der Gruppe zeigt mit einem kleinen Dreieck, ob sie offen oder zu ist; ein Vorleseprogramm nennt denselben Zustand (Entscheidung 136).
  - Prüfung: standard · Komponententest; Bild aus `npm run live`, offen und zu · test
  - Beleg: test · tests/unit/renderer/src/components/extensions/FixedExtensions.test.ts; Bild offen und zu vom Review selbst aufgenommen; CI-Lauf 51869344142 grün · 97cc94796

Ausnahmen von der Testregel, vom Nutzer am 25.12.2026 bestätigt:

- `tests/unit/main/ipc/plugins/worktrees.test.ts` ab Zeile 54, Aufzählung aller Haupt-Teile: um die 15 neuen Kennungen ergänzt.
- `tests/unit/renderer/src/extensions/core-entries.node.test.ts` ab Zeile 185, Einträge der Liste der Erweiterungen: um die 15 festen ergänzt.
- `tests/unit/shared/plugins/registry.test.ts` ab Zeile 109, Erweiterungen ohne eigenen Vertrag: um die 15 Hüllen ergänzt.
- `tests/lint/core-glieder-erlaubt.ts`, `ALLOWED`: 15 leere Einträge; sie erlauben kein Glied von `core`.
- `tests/lint/ereignisse-der-erweiterungen.test.ts`: eine einzelne Ausnahme für die Kennung `terminal` mit Grund (Entscheidung 132); Ticket 48 streicht sie.

## Comments

- 2026-12-24, geschnitten mit `slice-tickets` aus dem Plan „App-Rahmen als reine Hülle“.
- 2026-12-25, Nacharbeit zum Review `rahmen-26-feste-erweiterungen` (RAHMEN26-1 bis 3):
  - **Abweichung von „vier Listen“:** Es ist eine fünfte Liste dazugekommen, `src/shared/plugins/messages.ts` (`coreMessages`). Dort stehen die Texte jeder Kern-Erweiterung, getrennt von `corePlugins`, damit die Oberfläche sie nicht vor dem ersten Bild lädt (performance/10). Ohne Eintrag dort hat eine Kern-Erweiterung keinen Namen in der Liste.
  - **Kriterium 5, Ausgabe von `npm run -s probe:remove -- --list`:**

    ```json
    ["git-control-center","design-studio","studio-assistants","system-monitor","harness-details","inbox","canvas","diagrams","worktrees","interactions","pull-requests","github-control-center","azure-devops","extension-development","sessions","terminal","board","workflows","explorer","preview","work-contexts","settings","costs","autopilot","agent-access","project-map","outside-import","whiteboard","accounts"]
    ```

    Alle 15 neuen stehen darin, von den 16 festen fehlt nur `git`. Grund der Ausnahme (`NOT_PROBED` in `scripts/lib/plugin-removal-ids.mjs`): Ohne Git brechen 21 fremde Dateien schon in `tsconfig.node.json` (aus der Ausgabe der Prüfung vom selben Tag, nicht neu gefahren), darunter `src/main/git/panel-*.ts`, `src/main/app/phases/work.ts`, `src/main/workflows/triggers/cycles.ts`, `src/shared/extension-api/api.ts` und neun Tests. Sie nutzen Dienst, Texte und Ereignisse von Git direkt (architecture/130). `tsconfig.web.json` brach dabei ohne Fehlerzeile ab; die Zahl der Oberfläche fehlt also. Die Probe selbst lief lokal grün für `sessions` und `work-contexts`; die übrigen prüft der Job „Probe Entfernen“ am Pull Request.
  - **Kriterien 2 und 3, App gegen Clickdummy:** Bilder aus `npm run live` (1200 px breit, Deutsch, dunkel) gegen den Clickdummy (1030 px). Eingeklappt gleich: dieselben schaltbaren Zeilen, darunter „Immer an 16“, dann „Für alle Ordner“ und „Aus diesem Ordner“; ohne Dreieck vor der Überschrift, in beiden. Mit fehlgeschlagener „Sessions“ gleich: offen, „Immer an 16 · 1 fehlgeschlagen“, Zeilen nach Kennung mit „fest“, in der App ist auch die Zeile „Sessions“ mit „fehlgeschlagen · abgestürzt“ an ihrem Platz zu sehen (im Bild des Clickdummys liegt sie unter dem Rand). Unterschiede nur außerhalb der Gruppe: Rahmen und Breite des Fensters. **Die Bilder liegen nur im Scratchpad der Sitzung (`bilder-26`), nicht im Repository**, und sind nach deren Ende weg.
  - **Kriterium 4, echte Tasten:** neue Journey „Tab erreicht „Immer an“, Enter klappt die festen Erweiterungen auf und wieder zu“ in `tests/e2e/jobs/16-minimap-einstellen/erweiterung-abschalten.e2e.mjs`. Rot gesehen mit gesperrtem Enter (`@keydown.enter.prevent` am `summary`: Schritt „Enter klappt die Gruppe auf“) und mit gesperrtem Tab (`tabindex="-1"`: Schritt „Tab am letzten Schalter“). Der Komponententest, der „Tab, Enter“ im Namen trug, klickt nur; er heißt jetzt danach.
  - **RAHMEN26-1:** Fiel eine Kennung als Nutzer-Erweiterung mit `reserved-id` aus, erfüllt die gleichnamige Kern-Erweiterung das `uses` anderer Nutzer-Erweiterungen nicht mehr (`lackedBy` in `src/shared/extension-api/discover.ts`): im Fenster „braucht X“, kein Start im Host, keine Einträge im App-Menü. Aus dem Ordner gilt das nur für denselben Ordner.
  - **RAHMEN26-3:** Der Weg beim Umbenennen steht ganz in `docs/breaking-changes.md`.
- 2026-12-25, nachgezogen mit den Entscheidungen 132 bis 136: Ausnahmen zeilengenau, Kriterium zum Dreieck.
- 2026-12-25, Entscheidungen 132, 133, 135 und 136 gebaut:
  - **132, Kennung `terminal`:** `TERMINAL_UNTIL_MOVED` in `tests/lint/ereignisse-der-erweiterungen.test.ts` nimmt nur `terminal` aus. Neue Fälle: Jede andere vergebene Kennung scheitert auch für eine feste, und die Ausnahme wird rot, sobald der Kern kein `terminal.*` mehr meldet (Ticket 48). Beides rot gesehen: ohne `terminal.ended` im Katalog scheitert der zweite Fall, mit einer Ausnahme für alle festen scheitern die zehn anderen Kennungen.
  - **133:** 15 leere Einträge in `ALLOWED`; `core-glieder.test.ts` ist grün.
  - **135:** im Englischen „Feature Backlog“ und „Work Contexts“, sonst kein Text geändert.
  - **136, Dreieck:** Es ist das Zeichen, das der Browser vor jedes `summary` setzt, wie in den übrigen Einstellungen (`ProviderCallFixed`, `ProviderDiagnostics`, `ErrorDetails`). Vorher schluckte `display: flex` es. Es hängt links im Rand, deshalb steht „Immer an“ weiter in einer Flucht mit „Eingebaut“ und „Für alle Ordner“ (gemessen: alle bei x = 324,9 px). Es dreht sich nicht, sondern wechselt; `prefers-reduced-motion` braucht keine Regel. Accessibility-Baum der App (`Accessibility.getFullAXTree`): „Immer an16“, `DisclosureTriangle`, `expanded` false und true; `aria-expanded` ist nicht nötig. Ohne Weiteres stand das Zeichen dort als eigener `ListMarker` „▸“; ein leerer Ersatztext (`content: … / ''`) nimmt es heraus. Komponententest in `FixedExtensions.test.ts`, rot gesehen mit `flex`, ohne die Regel für „offen“ und ohne den leeren Ersatztext.
  - **Bilder:** zu, offen und mit Fokus aus `npm run live`, doppelte Auflösung, nur dunkel: Die App hat kein helles Farbschema (`useDarkTheme` in `app-shell.ts`, `color-scheme: dark`). Sie liegen nur im Scratchpad der Sitzung.
  - **Von Ticket 26 geänderte `expect`-Zeilen im Bestand** (gegen `origin/pr-357/stand`, `cbddabf52`; Zeilen im heutigen Stand):
    - `tests/unit/main/ipc/plugins/worktrees.test.ts`: `expect` in Zeile 40, erwartete Liste um die Zeilen 56 bis 71 ergänzt.
    - `tests/unit/renderer/src/extensions/core-entries.node.test.ts`: `expect` in Zeile 50, erwartete Liste um die Zeilen 192 bis 207 ergänzt; dazu der Helfer `fixedArea` (Zeilen 37 bis 45).
    - `tests/unit/shared/plugins/registry.test.ts`: `expect` in den Zeilen 107 bis 109, erwartete Liste um die Zeilen 113 bis 128 ergänzt; aus einer Zeile wurden mehrere.
    - `tests/unit/renderer/src/components/settings/SettingsExtensionsGroup.test.ts`, Zeile 38: statt der Zeile „Sessions · Terminal · Dateien · Feature Backlog · Fenster · Einrichtung“ steht die Überschrift der Gruppe, damals `'Immer an16'`, jetzt `'Immer an 16'` (Ausnahme „Immer an“ in Kriterium 6, Entscheidung 137).
    - Ohne `expect`: `tests/lint/core-glieder-erlaubt.ts`, Zeilen 415 bis 431 (`ALLOWED`); `tests/lint/ereignisse-der-erweiterungen.test.ts`, Zeilen 20 bis 22 (`RESERVED`, gleiche Werte, als Text typisiert) und 36 (die Ausnahme); in `tests/unit/scripts/plugin-removal.test.ts`, Zeile 337, nur der Name des Falls.
  - **Kriterium 5, Probe „Entfernen“:** lokal grün, je „keine fremde Datei bricht“, für `board`, `workflows`, `preview`, `settings`, `costs`, `autopilot`, `agent-access`, `project-map`, `outside-import` und `whiteboard`. Mit `sessions` und `work-contexts` (oben) sind hier zwölf von 15 belegt; für `terminal`, `explorer` und `accounts` steht kein Lauf in diesem Ticket.
  - **Lokale Prüfung:** Regeltests (Projekt `lint`), `npm run quality:change`, `npm run typecheck` und die Journey `erweiterung-abschalten` grün. `vue-tsc` läuft auf diesem Rechner nur in der Probe mit. Unit-Tests zu den Änderungen: 51 Fälle in 15 Dateien rot, dieselben 51 auch auf `origin/pr-357/stand` (echtes Git, `ssh-keygen`, Rechte unter root, `azure-devops/pull-request-*`).
- 2026-12-25, zweite Gegenprüfung (RAHMEN26-W1): Die Behebung von RAHMEN26-1 galt für jede vergebene Kennung. Lag neben einer laufenden Erweiterung mit `uses: ['canvas']` oder `['git']` ein Ordner dieses Namens, der schon vorher ausfiel, startete sie nicht mehr. Jetzt gilt sie nur für die 15 hier vergebenen (`LATE_RESERVED` in `src/shared/extension-api/discover.ts`, Entscheidung 134); für frühere bleibt es beim alten Verhalten (A6).
  - **Vorlesetext (Entscheidung 137):** Die Überschrift heißt für Vorleseprogramme jetzt „Immer an 16“, bei einem Fehlschlag „Immer an 16 · 1 fehlgeschlagen“. Gemessen in Chromium (Accessibility-Baum, alt gegen neu): vorher „Immer an16“ und der Fehlschlag gar nicht; Lage der Zahl und des Fehlschlags auf den Pixel gleich. Das neue Wort sagt `aria-live` an, statt `role="status"`, das nicht zum Namen zählte.
  - **Geänderte Erwartung im Bestand:** `tests/unit/renderer/src/components/settings/SettingsExtensionsGroup.test.ts`, Zeile 38: `'Immer an 16'` statt `'Immer an16'` (Entscheidung 137).
  - **Kriterium 5, Probe „Entfernen“:** auf `eb4069828` auch für `terminal`, `explorer` und `accounts` grün, damit für alle 15.
- 2026-12-26, Nacharbeit zum Review (RAHMEN26-4 bis 6):
  - **RAHMEN26-4:** Ist die Nutzer-Erweiterung mit einer der 15 Kennungen defekt (kaputtes oder fehlendes Manifest, falsche `id`), steht auch dann als „braucht X“, wer sie nutzt. `lackedBy` zählt jeden Grund, nicht nur `reserved-id`. `docs/breaking-changes.md` sagt jetzt, dass eine Erweiterung ohne ihr Gegenstück neu startet.
  - **RAHMEN26-5:** `fixed-areas.test.ts` vergleicht das Ende der Liste mit allen 15 Namen statt mit den Hüllen; so zieht jeder Bereich um, ohne diese Erwartung zu ändern.
  - **RAHMEN26-6:** Die README des Clickdummys sagt, dass `#eingeklappt` und `#gruppe` der Entwurf ohne Dreieck sind.
- 2026-12-26, Haken nach „frei“ des Reviews auf `97cc94796` (CI-Lauf 51869344142 grün). Offen: Kriterium 5, `--list` und die Probe für alle 15 sind lokal belegt, der Job „Probe Entfernen“ läuft erst am bereiten Pull Request.
