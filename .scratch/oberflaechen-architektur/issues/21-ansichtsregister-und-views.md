---
stage: verify
---

# 21: Ansichtsregister und `views` in den Daten einer Erweiterung

**What to build:** Eine Erweiterung meldet Ansichten mit der Typ-ID `<erweiterung>.<name>` an; ein Register im Renderer hält sie, und dieselben Daten lassen sich aus einem Manifest übersetzen.

**Type:** task

**Blocked by:** 15

**Status:** ready-for-agent

Plan: [App-Rahmen als reine Hülle](../specs/app-rahmen-als-huelle.md) · Stufe 1 · Entscheidungen 2, 3, 5, 22, 51, 54, 71, 101, 105, 108, 122

**Anforderungen:** A3, A9, A20, A21

**Geteilte Dateien:** `src/shared/plugins/define.ts`, `src/shared/plugins/registry.ts`, `src/shared/plugins/manifest-to-plugin.ts`, `src/renderer/src/plugins/define.ts`, `packages/extension-api` (erzeugte Typen).
**Wartet auf:** Pull Request #351 in `main` und den Abgleich danach: #351 gibt `src/shared/plugins/define.ts` das Feld `operations`; dieses Ticket ergänzt `views` daneben (Entscheidung 76).


## Abnahmekriterien

- [x] `definePlugin` und `defineRendererPlugin` nehmen `views`: Typ-ID, Lader, Schema der Angaben und `stored`: ob die App die Ansicht merkt, dazu `name`, wenn sie heute anders heißt als ihre Typ-ID. Das Register gibt zu einer Typ-ID die Ansicht und zu gemerktem Namen und Angaben den Typ.
  - Prüfung: standard · Unit-Tests für Anmelden und Nachschlagen; ohne `stored` übersetzt die Datei nicht · test
  - Beleg: test · tests/unit/renderer/src/frame/view-register.node.test.ts und tests/unit/shared/plugins/views.test.ts; ohne `stored` übersetzt die Datei nicht; CI-Lauf 51869344142 grün · 97cc94796
- [x] Tragen mehrere Ansichten denselben gemerkten Namen, brauchen alle `takes`; fehlt es einer, scheitert der Start der zweiten Erweiterung mit Grund.
  - Prüfung: standard · Unit-Test mit zwei Ansichten eines Namens, mit und ohne `takes` · test
  - Beleg: test · tests/unit/renderer/src/frame/view-register.node.test.ts, gemerkter Name mit und ohne `takes`; CI-Lauf 51869344142 grün · 97cc94796
- [x] Zwei gleiche Typ-IDs lassen den Start der zweiten Erweiterung scheitern, mit einem Grund aus der geschlossenen Menge; die erste läuft weiter.
  - Prüfung: standard · Unit-Test mit zwei Erweiterungen derselben ID · test
  - Beleg: test · tests/unit/renderer/src/frame/view-register.node.test.ts, zwei Erweiterungen derselben ID (RAHMEN21-1); CI-Lauf 51869344142 grün · 97cc94796
- [x] Eine Ansicht erklärt in ihren Daten, ob sie gleich geladen wird; das darf nur eine Kern-Erweiterung. Ein Test hält die Liste der gleich geladenen Ansichten: Eine neue braucht dort eine Zeile. Zulässig ist der heutige Stand (Entwurf, „Gleich geladen“); jedes Ticket trägt seine Ansichten beim Anmelden ein.
  - Prüfung: standard · Unit-Test: Ein Manifest mit dieser Angabe wird abgelehnt; die Liste im Test ist nach diesem Ticket leer · test
  - Beleg: test · tests/unit/shared/plugins/views.test.ts, `eager` im Manifest abgelehnt, Liste leer; CI-Lauf 51869344142 grün · 97cc94796
- [x] Ein Manifest-Beispiel mit `views` übersetzt `manifestToPlugin` in dieselben Daten wie die Kern-Form. Ein echtes Manifest mit `views` lehnt `readManifest` mit `invalid-manifest` ab, statt den Schlüssel still zu streichen (Entscheidung 108).
  - Prüfung: standard · Unit-Test vergleicht beide Formen; ein zweiter prüft die Ablehnung · test
  - Beleg: test · tests/unit/shared/plugins/views.test.ts, beide Formen gleich, echtes Manifest `invalid-manifest`; CI-Lauf 51869344142 grün · 97cc94796
- [x] Die Beiträge sind in `@minimap/extension-api` als `unstable` markiert; die erzeugten Typen des Pakets stimmen.
  - Prüfung: standard · Lint-Test der erzeugten Typen · test
  - Beleg: test · tests/lint/typenpaket.test.ts; CI-Lauf 51869344142 grün · 97cc94796
- [x] Gegenüber `main` ist keine `expect(`-Zeile und keine Eingabe eines Falls in bestehenden Tests entfernt oder geändert, in Unit-Tests und E2E; erlaubt sind Importpfade und Mocks der Listen.
  - Prüfung: standard · `git diff main -- tests` zeigt keine entfernte oder geänderte `expect(`-Zeile oder Eingabe · manual
  - Beleg: befehl · `git diff` der Tests, vom Review gelesen: einzige entfernte Zeile ist ein Import; CI-Lauf 51869344142 grün · 97cc94796

## Comments

- 2026-12-24, geschnitten mit `slice-tickets` aus dem Plan „App-Rahmen als reine Hülle“.
- 2026-12-25, Entscheidung 80: Mit dem Register fällt die Zeile `src/renderer/src/frame/plugin-slots.ts` → `src/shared/workflows/autopilot-template.ts` auf der Ausgangsliste `imports/workflows.txt` weg; `LINES` in `tests/lint/rahmen-liste.test.ts` mit senken.
- 2026-12-25, Befund MAIN333-1 aus dem Review: Die Streichung steht jetzt als Kriterium. Offen: Das Ansichtsregister allein löst den Import nicht. Er hängt am Behälter `autopilotTemplates`, einem Beitrag nach Maß, und die löst erst Ticket 62. Den Weg legt der Entwurf fest (Ticket 13). Soll die Streichung nach Ticket 62, entscheidet das Luis, denn Entscheidung 80 nennt Stufe 1.
- 2026-12-25, nachgeführt: `LINES` gibt es seit TICKET-3 nicht mehr. Wer die Zeile aus Entscheidung 80 streicht, senkt stattdessen die Zahl in der ersten Zeile von `imports/workflows.txt` (heute `Zeilen: 11`). Das Kriterium nennt sie seit Entscheidung 91.
- 2026-12-25, nachgezogen mit den Entscheidungen 95 bis 110 (dritte Prüfung, Ticket 15).
- 2026-12-25, nachgezogen mit den Entscheidungen 112 bis 118 (Nachprüfung, Ticket 15).
- 2026-12-25, vor dem Bau von Stufe 1 nachgelesen: Dateien mit eigener Ansicht: Kopf, Hinweise und Umschalter der Vorschau (`FilePreview.vue`) bleiben stehen, und der Weg zurück aus dem Quelltext auch; bis zu einer anderen Entscheidung gilt das heutige Verhalten, A6. Die Daten einer Ansicht mit `files` dürfen das nicht verbauen. Test: eine Ansicht mit `files` und die allgemeine für `file` nebeneinander anmelden, unabhängig von der Reihenfolge gilt die mit `files`.
- 2026-12-25, vor dem Bau von Stufe 1 nachgelesen: Ein Manifest darf denselben Namen für Seite, Ribbon-Bereich und Feldart nutzen; bis zu einer anderen Entscheidung gilt das heutige Verhalten, A6. Test: ein solches Manifest startet, die drei Beiträge stehen einzeln im Register.
- 2026-12-25, Entscheidung 122: Das Kriterium zur Streichung von `autopilot-template.ts` steht jetzt in Ticket 62. Alter Wortlaut: „Die Zeile `src/renderer/src/frame/plugin-slots.ts` → `src/shared/workflows/autopilot-template.ts` ist aus `scripts/quality/app-frame/imports/workflows.txt` gestrichen, die Zahl in der ersten Zeile von `imports/workflows.txt` ist um eins gesenkt (Entscheidungen 80 und 91).“ Trägt schon hier ein Weg ohne den Import, gilt er.
- 2026-12-25, Abgleich mit `main`: Zu `files` und `takes` klargestellt: `files` wird zuerst geprüft und braucht kein `takes`; ein Manifest kann `takes` nicht liefern. Unter mehreren Ansichten ohne `files` gilt weiter `takes`.
- 2026-12-25, gebaut, Kriterien noch offen zur Prüfung.
  - **Daten:** `definePlugin` nimmt `views` (`PluginView` in `src/shared/plugins/define.ts`: Regionen, Titel, `stored` als Pflicht, `name`, `params`, `files`, `eager`), der Renderer-Teil je Ansicht `load` und `takes`. Die Form im Manifest (`ExtensionView`) hat dieselben Felder ohne `eager`; `manifestToPlugin` übersetzt sie, `readManifest` lehnt sie noch ab.
  - **Register:** `registerViews` in `src/renderer/src/frame/view-register.ts`, gehalten vom Store `plugin-register`. Eine zweite Erweiterung mit derselben `id` reißt die eingetragene nicht mit.
  - **`files`:** Eine Ansicht mit `files` gilt vor allen ohne, gleich in welcher Folge und ohne `takes`. Die Datei kommt aus der Angabe `path`, der heutigen des Feldinhalts `file`; der Plan nennt die Quelle nicht. Die Ansicht trägt dafür `name: 'file'`. Die Endung rechnet `hasEnding` in `src/shared/plugins/registry.ts`, auch für `paneKindOf`: ohne Groß- und Kleinschreibung, auch mehrteilig. Belegen zwei dieselbe Endung, gilt wie heute die frühere unter den laufenden; läuft keine, die allgemeine. Darum fragt `typeOf` nur bei `files`, ob die Erweiterung läuft. Nennt eine Ansicht mit `files` doch `takes`, muss es ja sagen.
- 2026-12-25, für Ticket 22 (`ViewHost`):
  - `takes` kann werfen, und `typeOf` reicht den Fehler durch. `ViewHost` behandelt ihn als Ausfall der Ansicht, sonst fällt die Region aus.
  - Ohne `takes` prüft `typeOf` die Angaben nicht, auch bei `files` nur `path`. `ViewHost` prüft sie vor dem Zeigen mit `params` der Ansicht (`invalid-params`).
  - Der Vertrag kennt nur `load`. Ansichten mit `eager` löst `ViewHost` vorab auf, damit sofort da bleibt, was heute sofort da ist (Entscheidung 101).
- 2026-12-25, vor den Tickets 27, 28 und 35 zu klären:
  - **Namen abgeleiteter Ansichten:** Seite, Ribbon-Bereich und Inhaltsart dürfen gleich heißen. Würden sie zu Ansichten, trügen sie dieselbe Typ-ID `<erweiterung>.<name>`; im Satz `views` überschrieben sie sich still.
  - **Quelle der Nutzer-Ansichten:** nicht `userParts`. Der Store `user-extensions` setzt sie neu, sobald sich ändert, was läuft; das Register hinge dann an sich selbst und liefe endlos. Heute liest es nur die Teile des Kerns.
  - **Stände der Vorschau (35):** Kopf, Umschalter und Hinweis lesen sechs Stände (`ViewMode` in `src/renderer/src/preview/file-view.ts`), der Vertrag kennt nur `close` und `unsupported`. Auch der Hinweistext (heute `banner`) hat noch keinen Platz.
  - **Übrige Leser der Endungen (35):** Die für Nutzer reservierten Endungen (`paneKindFiles` in `src/main/app/scheme-parts.ts`), `paneKindConflicts`, `plugins/leaving.ts` und `use-closing-pane-kinds.ts` lesen nur `paneKinds`. Zieht eine Inhaltsart nach `views` um, lesen sie auch `files`.
- 2026-12-25, zu Entscheidung 122: Der Weg ohne den Import von `autopilot-template.ts` übersetzt nur mit einem undurchsichtigen Lader (`() => Promise<object>`) und einer Umwandlung beim Leser `use-autopilot-templates.ts`. Der Compiler prüft Anbieter und Leser dann nicht mehr gegeneinander. Darum bleibt der Import bis Ticket 62.
- 2026-12-25, nach der zweiten Gegenprüfung: Eine leere Liste `files` zählt wie keine, statt die Ansicht still verschwinden zu lassen. Eine Ansicht mit `files` und anderem Namen als `file` ist ein Befund (`plugin-view-files` in `pluginProblem`): Im Kern wirft er beim Laden der Liste, bei Nutzern gilt `invalid-manifest`.
- 2026-12-25, für den Plan der Nutzer-Erweiterungen: Dürfen `files` mehrteilige Endungen nennen (`.stand.json` im Beispiel `mit-ansichten.json`)? `contributes.paneKinds` erlaubt nur einteilige. Typenpaket und API-Referenz nennen es als offen.
- 2026-12-25, Nacharbeit zum Review `rahmen-21-ansichtsregister` (RAHMEN21-1 bis -3):
  - **Zwei gleiche Typ-IDs (Kriterium 3):** Die zweite Erweiterung einer `id` scheitert jetzt ganz. Der Store `plugin-slots` nimmt nur eingetragene Teile (`enteredParts` in `src/renderer/src/frame/view-register.ts`); Statuswörter, Folger und Fähigkeiten der zweiten gelten nicht. Der Grund `name-conflict` steht in `views.failed`. In der Liste der Erweiterungen steht er nicht: Sie hat je `id` eine Zeile, und die gehört der laufenden.
  - **Grenze:** Scheitert eine Erweiterung im Fenster an ihren Ansichten, laufen ihre Routen und Operationen im Hauptprozess weiter. Im Kern hält ein Test solche Stöße aus der ausgelieferten Liste fern. Zu lösen, bevor Nutzer-Erweiterungen Ansichten bringen.
  - **Endungen:** `pluginProblem` prüft jede Endung in `files` (mit Punkt, klein, auch mehrteilig) und meldet sonst `plugin-view-files`. `manifestToPlugin` lässt keine mehr still herausfallen.
- 2026-12-26, Haken nach „frei“ des Reviews auf `97cc94796` (CI-Lauf 51869344142 grün). Alle Kriterien belegt.
