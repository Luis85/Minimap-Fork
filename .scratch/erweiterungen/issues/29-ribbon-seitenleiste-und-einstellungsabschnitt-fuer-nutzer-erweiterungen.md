---
stage: backlog
---
# 29: Ribbon-Bereich, Liste der Seitenleiste und Einstellungsabschnitt für Nutzer-Erweiterungen

**What to build:** Eine Nutzer-Erweiterung erklärt im Manifest einen Ribbon-Bereich mit Liste in der Seitenleiste und einen eigenen Abschnitt in den Einstellungen. Ihr Renderer-Bündel bringt die Komponenten dafür, geladen beim ersten Gebrauch. Zweiter Teil der Behälter für Nutzer-Erweiterungen, abgespalten aus dem Review der Erweiterungs-Architektur vom 18. Dezember 2026 (Befund 3); der erste Teil ist [28](28-befehle-menue-kuerzel-und-statuswort-fuer-nutzer-erweiterungen.md).

**Type:** task

**Blocked by:** 25

**Status:** needs-triage

Plan: [spec.md](../spec.md) (Q8, Q13, Q14, Q17, Q18), [Architektur](../specs/architektur.md) §5, Ticket [18](18-behaelter-fuer-ribbon-und-seitenleiste.md) (Behälter für Kern-Erweiterungen), `src/shared/plugins/define.ts:66-88` (`PluginRibbonArea`), `src/renderer/src/plugins/define.ts:54-68` (`folderSettings`, `sidebarLists`, `ribbonCount`), `src/shared/extension-api/api.ts:240-259` (`ExtensionModule`), `src/renderer/src/extensions/user-entries.ts:166-178`.

## Entscheidungen

Vorschläge aus dem Review vom 18. Dezember 2026, offen zur Abnahme durch den Nutzer; nichts davon ist schon entschieden. Befunde am Code tragen Pfad und Zeile.

1. Befund am Code: Ribbon-Bereiche, Listen und Zähler gibt es seit 18, aber nur in `definePlugin` und `defineRendererPlugin`. Einstellungen einer Nutzer-Erweiterung stehen schon in der Liste der Erweiterungen, als Felder aus dem Schema des Manifests (`user-entries.ts:166-178`, Q18). Es fehlt der eigene Abschnitt mit eigener Komponente (Q13, Architektur §5). Der Kern hat dafür `folderSettings` (`src/renderer/src/plugins/define.ts:58`).
2. Abweichung vom Schnitt des Reviews: 29 wartet nur auf 25, nicht auf 26. Ribbon, Liste und Abschnitt sind Beiträge, die sich addieren, keine Fähigkeiten.
3. Das Manifest erklärt `contributes.ribbonAreas.<bereich>` mit den Daten von `PluginRibbonArea`: `title`, `icon`, `before`, `overview`, `page`, `focus`. Das Bündel bringt `sidebarLists.<bereich>` (Komponente mit `focusList()`), optional `ribbonCount.<bereich>` und `settingsSection` (Komponente). Komponenten bekommen das Kontextobjekt als Prop `context` wie Seiten (`ExtensionModule.pages`).
4. Frage: Woher kommt das Symbol eines Ribbon-Bereichs?
   - (a) aus der geschlossenen Menge `RibbonIcon` (`src/shared/search-icon.ts:34`);
   - (b) eine eigene SVG-Datei im Ordner der Erweiterung.
   Empfehlung: (a). Das hält das Ribbon ruhig und einheitlich; (b) braucht Regeln für Größe, Farbe und CSP.
5. Frage: Lädt ein Zähler im Ribbon das Bündel beim Start der App?
   - (a) nein: Bis zum ersten Gebrauch zeigt der Bereich keinen Zähler (Q17);
   - (b) ja, wenn `ribbonCount` im Manifest angekündigt ist.
   Empfehlung: (a), wie bei Statuswort und Aktivierung in 28 und 19.
6. Gespeicherte Bereiche einer entfernten Nutzer-Erweiterung (`sidebarTabs`, `ribbonOrder`) fallen still auf die Vorgabe zurück, wie in 18 für Kern-Erweiterungen.
7. Frage: Wie heißt der Befehl „Gehe zu“ eines Ribbon-Bereichs einer Nutzer-Erweiterung? Heute baut der Kern `go-${nameIn(plugin, id)}` (`src/shared/plugins/registry.ts:199`), für Nutzer also `go-<id>.<bereich>`.
   - (a) `<id>.go-<bereich>`: Wie jeder Befehl einer Nutzer-Erweiterung beginnt er mit `<id>.` (Q24), die CLI findet ihn im Namensraum der Erweiterung;
   - (b) `go-<id>.<bereich>` wie heute, als bewusste Abweichung von Q24.
   Empfehlung: (a). Ein Namensraum je Erweiterung ist die Regel aus Q24; Kern-Bereiche behalten `go-<bereich>`. `stoppedCommands` und `iconsOf` bilden den Namen dann für Nutzer über `nameIn(plugin, 'go-' + bereich)`.

## Abnahmekriterien

- [ ] Das Manifest nimmt `contributes.ribbonAreas` an; ein `page`, das keine eigene Seite ist, ein unbekanntes `before` oder ein Symbol außerhalb von `RibbonIcon` liefert `invalid-manifest` mit Pfad. Prüfweg: Unit-Test in `tests/unit/shared/extension-api/manifest.test.ts`.
- [ ] Ein Ribbon-Bereich einer laufenden Nutzer-Erweiterung steht im Ribbon an seinem Platz, mit Befehl nach Entscheidung 7 unter „Gehe zu“. Beim ersten Öffnen lädt seine Liste aus dem Bündel in der Seitenleiste. Abgeschaltet verschwindet er ohne Neustart. Prüfweg: Komponenten-Test nach Vorbild `tests/unit/renderer/src/components/frame/plugin-area.test.ts` mit einer Probe über `manifestToPlugin`; E2E-Journey.
- [ ] Fehlt im Bündel die Liste zu einem Bereich aus dem Manifest, steht die Erweiterung als `load-failed`, und der Bereich verschwindet. Prüfweg: Unit-Test.
- [ ] Ein Zähler erscheint erst, wenn der Code läuft (Entscheidung 5), und zählt in die Summe der Titelzeile wie die des Kerns. Prüfweg: Unit-Test im Projekt `renderer-node` für `ribbon-counts`.
- [ ] `settingsSection` erscheint in der Liste der Erweiterungen unter dem Eintrag der Erweiterung, unter den Feldern aus dem Schema, und lädt beim Aufklappen. Prüfweg: Komponenten-Test der Liste der Erweiterungen.
- [ ] Gespeicherte Bereiche einer entfernten Nutzer-Erweiterung fallen still auf die Vorgabe zurück. Prüfweg: Unit-Test in `tests/unit/shared/settings.test.ts`.
- [ ] `docs/erweiterungs-api.md`, die Vorlage, die Typen des Pakets und `docs/breaking-changes.md` nennen die neuen Felder. Prüfweg: Grep nach `ribbonAreas` und `settingsSection` in diesen Dateien; `tests/lint/typenpaket.test.ts` grün.

## Comments
