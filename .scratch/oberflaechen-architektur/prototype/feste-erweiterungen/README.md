# Feste Kern-Erweiterungen in Einstellungen › Erweiterungen ausprobieren

Der Clickdummy für G4 des Plans [App-Rahmen als reine Hülle](../../specs/app-rahmen-als-huelle.md) (Entscheidungen 8 und 25). Er zeigt, wie die Liste aussieht, wenn jeder feste Kernbereich eine eigene Zeile bekommt, und ob sie dann eine Gliederung braucht.

## Öffnen

- Mit Neuladen: `npm run clickdummy -- oberflaechen-architektur/feste-erweiterungen`, dann die Adresse aus der Ausgabe.
- Ohne Server: `npm run clickdummy:build -- oberflaechen-architektur/feste-erweiterungen` schreibt `dist/clickdummy.html` (nicht im Repo, 1,1 MB). Die Datei öffnet über `file:///` im eigenen Browser; die Browser-Ansicht der Claude-App zeigt sie nicht, weil sie dort keinen `sessionStorage` bekommt.

Der Knopf **Prototyp** unten rechts (gestrichelt, nicht Teil der App) öffnet das Panel der Werkbank: Zustand, Sprache, Randfall, Lastdaten.

## Zustände

| Hash | Was |
|---|---|
| `#heute` | Die Liste von heute: 14 Zeilen, die festen Kernteile in einer Zeile „Immer an: Sessions · Terminal · Dateien · Feature Backlog · Fenster · Einrichtung“ |
| `#zeilen` | Entscheidung 8: jede feste Kern-Erweiterung als Zeile, 29 Zeilen im Abschnitt „Eingebaut“ |
| `#gruppe` | Variante: die 13 festen unter der Überschrift „Immer an“, aufgeklappt |
| `#eingeklappt` | Variante: dieselbe Gruppe zu, mit ihrer Zahl |
| `#zeilen&fehlgeschlagen` | Randfall: die feste Erweiterung „Sessions“ ist abgestürzt |
| `#zeilen&last` | Lastdaten: zwölf Erweiterungen „Für alle Ordner“ dazu |
| `#zeilen&lang=en` | Englisch; geht mit jedem Zustand |

Zum Durchklicken:

1. `#heute`, `#zeilen`, `#gruppe`, `#eingeklappt` nacheinander öffnen und die Länge der Seite vergleichen.
2. Mit Tab durch die Liste gehen. Jeder Schalter ist ein Halt, die Leertaste schaltet. Eine feste Zeile hat keinen Schalter und ist kein Halt.
3. In `#eingeklappt` mit Tab auf „Immer an“ gehen und Enter drücken: Die Gruppe klappt auf.
4. Den Randfall dazuschalten und die Zeile „Sessions“ suchen.

## Was echt ist und was erfunden

- Echt: die Komponenten `SettingsExtensions.vue` und `ExtensionRow.vue`, die 14 Zeilen von heute samt Ordnung (schaltbare vor festen, je nach Kennung), alle Texte der Zeilen und die Überschrift „Immer an“ (Katalog `extensions.fixed`).
- Erfunden: die 15 neuen Zeilen in [`eintraege.ts`](eintraege.ts). Zwölf feste (`sessions`, `terminal`, `board`, `workflows`, `explorer`, `environment-file`, `preview`, `work-contexts`, `settings`, `costs`, `autopilot`, `agent-access`) und drei schaltbare (`project-map`, `outside-import`, `whiteboard`). Kennungen, Namen und Zahl sind ein Vorschlag aus der „Einteilung“ des Plans, nicht entschieden (zweite Prüfung, `anforderungen` 3).
- Erfunden: die Gruppe „Immer an“ als aufklappbarer Abschnitt mit Zahl. Sie besteht aus der echten Zeile und einem `details`-Element des Entwurfs.
- Die Schalter merken sich ihren Stand nur im Clickdummy.

## Beobachtungen

Gesehen in Bildern eines Browsers ohne Fenster (1030 px breit, Deutsch und Englisch), Tastatur dort mit Tab, Leertaste und Enter geprüft. Nicht geprüft: Screenreader, schmale Breiten, helles Farbschema.

- `#heute` passt auf einen Bildschirm (rund 1050 px). `#zeilen` und `#gruppe` sind rund 1850 px hoch, `#eingeklappt` rund 1170 px.
- In `#zeilen` stehen 13 Zeilen ohne Schalter am Ende von „Eingebaut“. Die Orte „Für alle Ordner“ und „Aus diesem Ordner“ rutschen unter den ersten Bildschirm.
- Eine fehlgeschlagene feste Erweiterung verliert das Wort „fest“ und rutscht zwischen die schaltbaren (`#zeilen&fehlgeschlagen`), weil die Liste nach dem Zustand ordnet. Sie hat dort als einzige keinen Schalter.
- Die Zeile „Einstellungen“ der festen Erweiterung `settings` steht neben dem Knopf „Einstellungen“ der Zeilen mit eigenen Einstellungen.
- Tastatur: In `#gruppe` und `#eingeklappt` ist nach „Immer an“ kein Halt mehr in der Gruppe. Das passt, solange eine feste Zeile nichts zum Bedienen hat.
- Die drei neuen schaltbaren Zeilen (Projektkarte, Import, Whiteboard) sind eine neue Funktion: Heute lassen sie sich nicht abschalten.

## Offen für die Entscheidung

1. Zeilen in der Liste (`#zeilen`), Gruppe (`#gruppe`) oder eingeklappte Gruppe (`#eingeklappt`)?
2. Was wird aus „Fenster“ und „Einrichtung“ der heutigen Zeile „Immer an“? Sie sind Rahmen und bekommen keine Zeile.
3. Welche Zeilen kommen dazu: die zwölf festen und drei schaltbaren aus diesem Vorschlag?
4. Wo steht eine fehlgeschlagene feste Erweiterung, und mit welchem Wort?
