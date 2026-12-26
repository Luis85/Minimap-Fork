# 35: Inhalte der Felder aus dem Register

**What to build:** Ein Feld zeigt seinen Inhalt über `ViewHost`; `LayoutPane.vue` importiert keinen Inhalt eines Bereichs mehr.

**Type:** task

**Blocked by:** 23, 26, 34

**Status:** ready-for-agent

Plan: [App-Rahmen als reine Hülle](../specs/app-rahmen-als-huelle.md) · Stufe 3 · Entscheidungen 19, 22, 36, 51, 58, 96, 102, 130, 131

**Anforderungen:** A2, A3, A6, A21

**Geteilte Dateien:** `components/frame/LayoutPane.vue`, `PaneActions.vue`, `MovePaneDialog.vue`, `frame/plugin-slots.ts`, `frame/tab-bar.ts`, `frame/pane-showing.ts`.

## Abnahmekriterien

- [ ] Jede Art von Feldinhalt ist eine Ansicht ihrer Erweiterung; `LayoutPane.vue` hat keinen der heute 8 Importe in Bereiche mehr. `StartingSessionPane.vue` liegt bei den Sessions.
  - Prüfung: standard · Importe von `LayoutPane.vue` in Bereiche: 0 · manual
- [ ] Was im Kopf eines Feldes zu einer Ansicht gehört, bringt die Ansicht mit: `PaneActions.vue` importiert `sessions/SplitSessionButton.vue` nicht mehr.
  - Prüfung: standard · Import entfällt; bestehende Tests des Teilens grün · test
- [ ] Bis Ticket 48 baut nur `EnvironmentTerminals.vue` Terminals und Shells auf; die Ansichten `terminal.session` und `terminal.shell` melden ihr nur den Platz.
  - Prüfung: critical · Komponententest: Session zugleich in Kachel, Feld und rechter Leiste ergibt eine Instanz · test
- [ ] `paneKinds` aus dem Manifest einer Nutzer-Erweiterung stehen als Ansichten mit `files` im Register.
  - Prüfung: standard · `user-pane-kinds.node.test.ts` unverändert grün · test
- [ ] Eine Ansicht mit `files` meldet der Vorschau einen der sechs Stände `loading`, `edit`, `readOnly`, `invalidAtStart`, `tooLarge` und `unavailable`; Kopf, Hinweis und Umschalter der Vorschau verhalten sich je Stand wie heute (Entscheidung 130).
  - Prüfung: standard · Komponententest je Stand; die bestehenden Tests der Vorschau unverändert grün · test
- [ ] Das Raster ist eine Ansicht der Sessions, keine Region.
  - Prüfung: standard · Der Rahmen importiert keine Datei des Rasters · manual
- [ ] Die App schreibt weiter die heutigen Namen der Feldarten; teilen, verschieben, schließen und ein gemerkter Stand verhalten sich wie vorher.
  - Prüfung: critical · Bestehende Tests der Anordnung grün; E2E `--affected` · test
- [ ] Gegenüber `main` ist keine `expect(`-Zeile und keine Eingabe eines Falls in bestehenden Tests entfernt oder geändert, in Unit-Tests und E2E; erlaubt sind Importpfade und Mocks der Listen.
  - Prüfung: standard · `git diff main -- tests` zeigt keine entfernte oder geänderte `expect(`-Zeile oder Eingabe · manual

## Comments

- 2026-12-24, geschnitten mit `slice-tickets` aus dem Plan „App-Rahmen als reine Hülle“.
- 2026-12-25, aus Ticket 13: `StartOverlay` und die vorab getippten Tasten zeichnet die Ansicht des Terminals selbst, nicht `LayoutPane.vue`. `unfinishedBuild` aus `frame/workspace-view.ts` zieht zu den Sessions, `SplitSessionButton.vue` kommt über `head` der Ansicht ([Importe ohne klare Stufe](../research/importe-ohne-stufe.md)).
- 2026-12-25, nachgezogen mit den Entscheidungen 95 bis 110 (dritte Prüfung, Ticket 15).
- 2026-12-25, nachgezogen mit den Entscheidungen 112 bis 118 (Nachprüfung, Ticket 15).
- 2026-12-25, vor dem Bau von Stufe 1 nachgelesen: Dateien mit eigener Ansicht zeigen weiter Kopf, Hinweise und Umschalter der Vorschau, samt Rückweg; bis zu einer anderen Entscheidung gilt das heutige Verhalten, A6. Test: Quelltext und zurück, die Ansicht hat ihren Stand behalten.
- 2026-12-25, vor dem Bau von Stufe 1 nachgelesen: Ungespeichertes in Canvas und nativem Chat liegt heute in Composables der gezeigten Komponente. Bis ihr Bereich umzieht, fragen ihre alten Wächter weiter; bis zu einer anderen Entscheidung gilt das heutige Verhalten, A6. Test (critical, ungespeicherte Arbeit): Feld, Tab dahinter und Fenster schließen fragen je einmal.
- 2026-12-25, vor dem Bau von Stufe 1 nachgelesen: Vorschau, Canvas und Ticketkopie melden dem Hauptprozess weiter ihre Feld-ID; bis zu einer anderen Entscheidung gilt das heutige Verhalten, A6. Test: zwei Felder, zwei verschiedene IDs.
- 2026-12-25, Entscheidung 130: Kriterium zum Stand einer Dateiansicht ergänzt.
- 2026-12-25, Entscheidung 131: Heißt die Dateiansicht einer Nutzer-Erweiterung wie ihre Seite, bekommt sie intern einen festen Zusatz; das Kriterium steht in Ticket 27.
- 2026-12-26, Hinweise aus Ticket 22 (Review RAHMEN22-1, 22-3 und 22-5), am Code auf `ad3f04894` nachgelesen, noch nicht mit einem Feld gebaut:
  - **Nach Dialog, Suche und Auswahl** lässt `ViewHost` den Fokus beim Auslöser. Bis Ticket 48 holt ihn das Terminal wie heute selbst zurück (`useTerminalFocus` in `use-session-terminal-focus.ts` und `use-shell-terminal.ts`): einem Knopf außerhalb nimmt es ihn, der Kopfzeile seines Feldes nicht, ⋯ nur nach „Umbenennen …“, „Beenden …“ und „Terminal schließen“. Der Platzhalter braucht dafür kein `refocus()`. Wandert die Entscheidung mit Ticket 48 in die Ansicht, fragt sie dort `focusStep` und `menuToRelease` und gibt sonst `false`. Nach einem Menü bleibt der Fokus heute nur beim Knopf des eigenen Feldes und bei Menüs mit `focusMenuOpener`; einem anderen Knopf außerhalb nimmt ihn das Terminal auch dann (`overlays.top?.id` ist eine Quelle von `useTerminalFocus`). `ViewHost` fragt nach einem Menü nicht (Ticket 48).
  - **`.pane-more` in `menuToRelease`** bleibt bis zu diesem Ticket. Es entfällt erst, wenn die Region sagt, dass der Auslöser ⋯ des Feldes war; aus dem Vertrag erfährt die Ansicht das noch nicht.
  - **`focus()` am Platzhalter:** `terminal.session` und `terminal.shell` brauchen eines, das dem Terminal den Fokus gibt und `true` sagt. Ohne nimmt ihn die Hülle nach dem Zeigen, und die Absicht des Terminals gilt nicht mehr (`intentTracker`: Der Fokus liegt nicht mehr, wo er lag). Dasselbe gilt, wenn ihn nach einem Dialog niemand hat.
  - **Beim Aktivieren eines Feldes** hält heute die Kopfzeile den Fokus, wenn der Klick dort war. `ViewHost` sieht nur den eigenen Inhalt; die Region schaltet dort `takesFocus` aus, solange die Kopfzeile ihn halten soll.
  - **Namen** für Inhalte, die niemand zeichnet, kommen aus `typeOfNamed` und `titleOfView`; den Fehler daraus meldet die Region. Eine Ansicht mit `eager` steht frühestens nach einem Microtask.
  - **Wirft ein Teil einer Ansicht**, die schon steht, bleibt sie samt Entwurf. Verloren geht, was in einem Eingabefeld des werfenden Teils stand, und alles, wenn ihr ganzes Bild ausfällt (Einzelheiten in Ticket 24). Vor der Umstellung prüfen, wo Vorschau, Chat und Canvas ihren Entwurf halten: Er gehört in einen Store oder in den Zustand der Ansicht, nicht in ein Feld eines Teils.
- 2026-12-26, Hinweis aus Ticket 23: Der Rahmen fragt vor dem Verlassen nur nach Inhalten in Feldern und Seiten der Tabs (`heldOf` in `frame/held-contents.ts`), nicht nach dem, was eine Ansicht mit `region="nested"` aufnimmt. Hat eine solche innere Ansicht `leave`, ginge ihr Inhalt beim Schließen der äußeren ohne Frage; nur beim Fenster wird sie gefragt. Vorher lösen. Mit `leave` gehört ein Entwurf immer in einen Store, der Zustand der Ansicht reicht nicht: Der Rahmen fragt auch nach einem Ausfall.
- 2026-12-26, Hinweise aus Ticket 23 (RAHMEN23-6):
  - `lifeOf` (`frame/view-lifetime.ts`) sieht nur den Hauptbereich. Was eine Ansicht mit `region="nested"` aufnimmt oder was rechts steht, nennt sie `gone` oder `parked`, obwohl es gezeichnet ist. Die Region fragt zuerst ihre eigenen Plätze (`homeOf`) und baut nichts allein nach `lifeOf` ab.
  - Die Rückfrage vor dem Verlassen vergleicht Inhalte je Ansicht nach allen Angaben (`sameHeld` in `frame/held-contents.ts`; Sessions in Feldern nach ihrer ID), nicht nach `identity`. Sie fragt also zu viel, nie zu wenig: Zeigt eine Ansicht mit anderem gemerktem Namen denselben Inhalt weiter, etwa eine Seite neben einem Feld, wird trotzdem gefragt.
