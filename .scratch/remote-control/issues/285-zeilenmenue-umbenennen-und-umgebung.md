# 285: Im Menü einer Session der Übersicht: Umbenennen und Umgebung ansehen

**What to build:** Das Menü an der Zeile einer Session bekommt „Umbenennen“ und „Umgebung“. Beides öffnet sich über der Übersicht, ohne den Chat zu öffnen.

**Type:** task

**Status:** ready-for-agent

Meldung: FB-092, FB-093 · Verwandt: 120, 204 (umbenennen), 210, 221, 237, 260 (Menü im Chat), 261 (drei Reiter), 281, 286 (Bäume zuklappen)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Der Nutzer: „in der session overview im kontextmenü möchte ich […] sessions umbenennen können, in einem modal das session environment anzeigen lassen“

**Nutzen:** Aufräumen und Nachsehen geht für mehrere Sessions hintereinander, ohne jede zu öffnen und wieder zurückzugehen.

## Befund

- Das Menü an der Zeile (`RowMenu.vue`) kennt Favorit, „Nach oben“, „Nach unten“ und eigene Gruppen. Es gilt für das ganze Gespräch; Zweige haben kein eigenes Menü. Umbenennen betrifft aber immer genau einen Chat.
- Es steht nur auf Geräten, die steuern dürfen (`device.control`). Die Umgebung nur anzusehen, braucht dieses Recht nicht.
- Umbenennen gibt es im geöffneten Chat (`ChatMenu.vue`, `NameDock.vue`), nur für native Chats offener Projekte.
- Die Angaben zur Umgebung, also womit und wo eine Session arbeitet, stehen seit 261 in einem der drei Reiter von „Mehr zum Chat“ (`ChatSheet.vue`, `ChatFacts.vue`). Auch dieses Blatt öffnet sich nur aus dem Chat.

**Folgerung:** Beide Bausteine gibt es. Neu sind der Weg aus der Übersicht und ein Menü auch an Zweigen.

## Abnahmekriterien

- [ ] Jede Session der Übersicht hat ein Menü, auch Zweige. Was für das ganze Gespräch gilt (Favorit, Stelle, Gruppe), steht nur am obersten Chat.
  - Prüfung: standard · Komponententest · Nutzer
- [ ] „Umbenennen“ öffnet das Feld mit dem heutigen Namen über der Übersicht und ändert genau diese Session. Abbrechen ändert nichts; danach stehen Liste, Rollstelle und Fokus wie zuvor.
  - Prüfung: standard · Komponententest · Nutzer
- [ ] Scheitert das Umbenennen, bleiben alter Name und Eingabe stehen, und der Grund steht da. Umbenennen läuft über denselben Weg und dieselben Rechte wie in 204; wo es dort nicht geht, fehlt der Eintrag.
  - Prüfung: critical · Komponententest und vorhandene Tests am Rechner
- [ ] „Umgebung“ öffnet „Mehr zum Chat“ gleich mit dem Reiter zur Umgebung. Schließen führt in die Übersicht zurück.
  - Prüfung: standard · Komponententest · Nutzer
- [ ] Das Blatt zeigt dieselben Angaben wie aus dem Chat. Was nur der geöffnete Chat weiß, fehlt oder wird nachgeladen; nichts steht falsch oder leer da.
  - Prüfung: standard · Komponententest mit nativem Chat und Terminal
- [ ] Die Umgebung lässt sich auch ohne das Recht zu steuern ansehen; ändern lässt sich dort dann nichts.
  - Prüfung: critical · Komponententest
- [ ] Das Öffnen des Menüs oder Blatts gilt nicht als Lesen oder Öffnen der Session und wechselt die Ansicht nicht.
  - Prüfung: standard · Komponententest
- [ ] Bei 320 px bleibt der Titel auch an eingerückten Zweigen lesbar, jedes Ziel misst mindestens 44 px, und die Tastatur verdeckt das Namensfeld nicht.
  - Prüfung: review · Test im Browser, dazu am iPhone · Nutzer

## Comments

- 27.12.2026, Feedback: Annahmen: „Kontextmenü“ ist das vorhandene Menü „⋯“ an der Zeile; langes Drücken bleibt dem Ziehen vorbehalten (224). „Session environment“ meint die Angaben im Reiter zur Umgebung, nicht Umgebungsvariablen. Umgebungsvariablen gehören nicht aufs Handy, sie können Zugangsdaten enthalten.
- 27.12.2026, Projektleitung: Freigegeben, 285 und 286 zusammen, nach 279 und 280, vor 272 und 281. Die Annahmen gelten.
