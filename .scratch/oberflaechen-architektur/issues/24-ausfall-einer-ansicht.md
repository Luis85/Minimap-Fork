# 24: Ausfall einer Ansicht: „nicht verfügbar“

**What to build:** Fällt eine Ansicht aus, zeigt ihre Region „nicht verfügbar“ mit dem Grund als Wort, wo es hilft mit „Erneut versuchen“, oder die eingebaute Ansicht, wenn ein Ersatz ausfiel.

**Type:** task

**Blocked by:** 22

**Status:** ready-for-agent

Plan: [App-Rahmen als reine Hülle](../specs/app-rahmen-als-huelle.md) · Stufe 1 · Entscheidungen 15, 23, 61, 106

**Anforderungen:** A18, A21

Kein Clickdummy (Entscheidung 61): Aussehen wie das heutige unbekannte Feld (`unresolved` in `frame/layout.ts`).

## Abnahmekriterien

- [ ] Die Gründe sind eine geschlossene Menge: Der Lader scheitert, die Ansicht wirft beim Zeichnen, die Erweiterung ist fehlgeschlagen oder abgeschaltet, abgesicherter Start, Art unbekannt, Angaben ungültig.
  - Prüfung: standard · Typ mit genau diesen Gründen; Test je Grund · test
- [ ] Die Region zeigt „nicht verfügbar“ mit dem Grund als Wort, in beiden Sprachen, mit `role` für die Ansage; der Rest des Fensters bleibt bedienbar.
  - Prüfung: standard · Komponententest je Sprache; `npm run live` für das Bild · test
- [ ] „Erneut versuchen“ steht nur, wenn der Lader scheiterte oder die Ansicht beim Zeichnen warf, und lädt die Ansicht neu, ohne Neustart der App.
  - Prüfung: standard · Komponententest je Grund: Knopf da oder nicht, zweiter Versuch gelingt; in der echten App geprüft, dass ein gescheiterter `import()` wirklich neu lädt · test
- [ ] Fällt eine Ansicht aus, endet kein Prozess: Eine Shell oder Session läuft weiter und ist nach „Erneut versuchen“ wieder da.
  - Prüfung: critical · Komponententest mit einer Shell, deren Ansicht beim Zeichnen wirft: kein Aufruf zum Beenden · test
- [ ] Die Liste der Erweiterungen nennt den Grund der betroffenen Erweiterung.
  - Prüfung: standard · Komponententest der Zeile · test
- [ ] Gegenüber `main` ist keine `expect(`-Zeile und keine Eingabe eines Falls in bestehenden Tests entfernt oder geändert, in Unit-Tests und E2E; erlaubt sind Importpfade und Mocks der Listen.
  - Prüfung: standard · `git diff main -- tests` zeigt keine entfernte oder geänderte `expect(`-Zeile oder Eingabe · manual

## Comments

- 2026-12-24, geschnitten mit `slice-tickets` aus dem Plan „App-Rahmen als reine Hülle“.
- 2026-12-25, nachgezogen mit den Entscheidungen 95 bis 110 (dritte Prüfung, Ticket 15).
- 2026-12-26, Hinweise aus Ticket 22 (Review RAHMEN22-3 und 22-5):
  - Ein Ausfall kommt als Ereignis `failed` von `ViewHost` mit Grund, je Art und Angaben einmal, und mit `undefined`, sobald er nicht mehr gilt; der Platz bleibt leer. Verdecken und wieder Zeigen ist kein neuer Versuch, ein anderer Typ oder andere Angaben schon. „Erneut versuchen“ fehlt.
  - Der Platz zeigt eine Ansicht auch, wenn ihre Erweiterung abgeschaltet oder fehlgeschlagen ist; `extension-off` und `safe-start` fehlen in `ViewFailure`. Das muss vor der ersten umgestellten Region stehen (Ticket 27).
  - Steht die Ansicht schon und wirft nur ein Teil von ihr, fällt sie nicht aus: Sie bleibt samt Entwurf, der Fehler steht im Protokoll, `failed` kommt nicht. Stehen nach dem Zeichnen nur noch Kommentare und leere Texte im Platz, fehlt ihr ganzes Bild, und sie fällt aus, gleich ob ihre Wurzel ein Element, ein Teil neben `v-if`, ein Slot, `Suspense` oder eine Funktion ist (`isBlank` in `frame/view-loading.ts`).
  - Was Vue 3.5 dabei tut, im Entwicklungs- und im gepackten Build gleich (dort `#runtime-<nr>` statt der Worte): Bei `render function` (1) steht an der Stelle des Teils ein leerer Kommentar, und alles darin ist abgebaut, bis er wieder zeichnet. Bei `setup function` (0) steht ein neuer Teil leer oder unvollständig da. Bei `component update` (15) bricht Vue mitten im Einsetzen ab, das alte Bild bleibt teilweise stehen, und das nächste Zeichnen setzt es fort.
  - Offen für hier, der Rest daraus: Der Nutzer erfährt von einem fehlenden Teil nichts. Ein Entwurf in einem Eingabefeld des werfenden Teils geht verloren. Fällt die Ansicht als Ganzes aus, geht jeder Entwurf mit, der nur in ihr lag; der Knopf „Erneut versuchen“ holt ihn nicht zurück.
  - Scheitert das Einsetzen (15), bricht Vue das ganze Zeichnen ab, das gerade läuft. Liefe die Ansicht im Zeichnen der Region mit, bliebe deren Rest für immer stehen, und auch ihr Abbau würfe. Darum zeichnet sie in einem eigenen Durchgang (`ViewDrawing.vue`). Steht sie noch nicht, fällt sie mit `render-failed` aus, der Platz baut sie ab, und andere Angaben sind ein neuer Versuch. Kämen die guten Daten nur aus ihr selbst, erscheint sie ohne „Erneut versuchen“ nicht mehr; ohne den Ausfall stünde sie ohne Fokus und Esc da (Gegenprüfung VH2-2).
  - Rest davon (RAHMEN22-14): Scheitert das Einsetzen eines Teils in einer Ansicht, die schon steht, kann auch ihr Abbau werfen. Dann bleibt ihr altes Bild stehen, und der Ausfall wird der nächsten Ansicht zugeschrieben. Nachgestellt mit einem werfenden Attribut vor einem Kind; ohne `ViewHost` verhält sich Vue gleich, ein echter Aufrufer ist nicht bekannt.
