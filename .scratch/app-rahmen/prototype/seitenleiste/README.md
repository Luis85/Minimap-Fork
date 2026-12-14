# Linke Seitenleiste neu ausprobieren

[Clickdummy öffnen](clickdummy.html). Eine Datei ohne Build, läuft direkt in einem Desktop-Browser. Farben, Schriften, Knöpfe, Titelzeile, Statusleiste und Seitenleiste sind aus der App kopiert (`styles/tokens.css`, `base.css`, `buttons.css`, `utilities.css`, `components.css`, `pages.css`, `sessions/status.css`, `TitleBar.vue`, `FolderSwitcher.vue`, `TitleAttention.vue`, `EnvironmentView.vue`, `EnvironmentStatusBar.vue`, `SidePanel.vue`, `SidebarViews.vue`, `SessionTree.vue`, `SessionTreeRow.vue`, `ExplorerSearchHeader.vue`, `FileExplorer.vue`, `WorktreeList.vue`, `WorktreeItem.vue`, `StudioPanel.vue`). Jeder Block nennt seine Herkunft im Kommentar. Das Menü „Filtern“ ist aus `TicketStatusMenu.vue`, `buttons.css` (`.menu-item`, `.chip-button`), `NativeOptionMenu.vue` (Gruppen) und `ContextMenu.vue` (Trennlinie) kopiert. Symbole kommen aus `AppIcon.vue`; neu gezeichnet im selben Strich sind nur Inbox, Workflows, Studio und Filtern (Trichter).

Grundlage: das Dossier [`../../research/seitenleiste-links/dossier.md`](../../research/seitenleiste-links/dossier.md), Abschnitt „Informationsarchitektur-Vorschlag für den Klick-Dummy“, und die Experimente EXP-03, EXP-04 und EXP-07.

## Varianten

Gewählt ist **D „Ribbon“**; ohne Adresse öffnet der Clickdummy D. Die anderen Varianten bleiben für den Vergleich im Testmodus (EXP-03) erreichbar: in der Leiste **Prototyp** (oben rechts, D steht dort als „gewählt“ zuerst) oder über `#v=ist|a|b|d`.

- **Heute (`ist`):** Reiter „Work | Dateien | Worktrees | Studio“. In „Work“ die Zeilen Workspace, Alle Sessions, Feature Backlog, Workflows (mit laufenden Läufen darunter) und Inbox, dann der Session-Baum.
- **A „Zwei Zonen“ (`a`, Empfehlung der Recherche):** oben immer die Orte Workspace, Alle Sessions, Feature Backlog, Inbox, Workflows, Studio mit Zähler als Wort; darunter Reiter nur für Objektbäume „Sessions | Dateien | Worktrees“. Schalter **C „Braucht dich zuerst“** (`&c=1`) setzt eine kurze Liste darüber.
- **B „Orte oben, Inhalt folgt dem Ort“ (`b`):** eine Liste mit acht Orten ohne Umschalter; darunter steht, was zum gewählten Ort gehört (Felder, Session-Baum, Features, Inbox, Workflows, Worktrees, Dateien, Prototypen).
- **D „Ribbon“ (`d`, gewählt):** eine schmale Symbolleiste ganz links als Hauptnavigation (Vorbild: die Ribbon in Obsidian). Ein Bereich wechselt den Inhalt der Seitenleiste und, wo es eine gibt, die Seite im Hauptbereich. Jeder Bereich hat in der Seitenleiste eine Kopfzeile mit seinem Namen und höchstens seinen Aktionen (Plus, Alle zuklappen; bei Sessions dazwischen Filtern). Unten Einstellungen und Aus- und Einklappen der Ribbon (gemerkt im Browser, `&ribbon=open`). Eingeklappt steht rechts neben dem Symbol eine amberfarbene Zahl, nur bei Sessions und Inbox; das Wort steht in der Titelzeile („3 brauchen dich“) und im Namen des Knopfs. Ausgeklappt steht das Wort unter dem Namen, alle Zeilen gleich hoch. Ein Klick auf den gewählten Bereich klappt die Seitenleiste ein und wieder aus (wie die Aktivitätsleiste in VS Code); ein anderer Bereich öffnet sich und klappt sie dabei aus. Dateien und Worktrees haben keine eigene Seite.

## Zum Durchklicken

1. In jeder Variante: Session im Baum öffnen, „Datei suchen“ tippen (filtert den Baum, Pfeil runter und Enter öffnen), Feature Backlog, Inbox (Antworten schreibt eine Nachricht, der Zähler sinkt), Workflows und den laufenden Lauf, Studio und einen Prototyp, eine Datei (`PRODUCT.md`), einen Worktree.
2. Titelzeile: Seitenleiste ein- und ausklappen, Zurück und Vor (auch Alt+← und Alt+→).
3. Kürzel: Strg+P Datei suchen, Strg+Umschalt+E Dateien, Strg+Umschalt+S Sessions (beide mit Fokus im Baum), Strg+Umschalt+F Feature Backlog (nicht in „Heute“), Strg+Umschalt+A die nächste Session, die dich braucht.
4. Tastatur: Pfeiltasten in Reitern (links, rechts), Bäumen und Listen (hoch, runter; rechts und links klappen), in der Ribbon hoch und runter mit rovendem Tabindex, Enter öffnet.
5. Sessions in D: Knopf **Filtern** im Kopf (Enter, Leertaste oder Pfeil runter öffnen das Menü; Pfeile bewegen, Leertaste und Enter haken an, Escape und Tab schließen und geben den Fokus zurück, ein Klick daneben schließt). Im Menü „Status“ mit vier Häkchen und „Anzeige“ mit „Gruppiert“ oder „Ohne Gruppierung“. Ist ein Filter gesetzt, steht das Symbol in Akzentfarbe und unter dem Kopf der Chip „Filter aktiv: …“ mit einem Kreuz (Filter löschen).
6. Fenster unter 760 px: Die Seitenleiste wird zur Schublade (Knopf in der Titelzeile, Escape schließt). In D bleibt die Ribbon stehen, eingeklappt; jeder Bereich öffnet die Schublade über dem Hauptbereich (und seine Seite darunter), der gewählte schließt sie wieder, Escape schließt sie und setzt den Fokus zurück auf die Ribbon.

## Testmodus (EXP-03, EXP-07)

„Testmodus starten“ in der Leiste **Prototyp** oder `#test` (auch `#test=3` ab Aufgabe 3). Die acht Aufgaben aus EXP-03, mit festen Namen:

1. Öffne die Session, die dich braucht
2. Öffne Datei PRODUCT.md, während Session „Dienstdiagnose“ offen bleibt
3. Wechsle zu Worktree feature/native-agent-sessions
4. Öffne den laufenden Workflow-Lauf
5. Öffne das Feature Backlog
6. Lies die Inbox
7. Zeige alle Sessions
8. Öffne den Prototyp „Epics“ im Studio

Jede Aufgabe beginnt im Workspace mit den Vorgaben der Variante. Gezählt werden der erste Klick (Beschriftung und Region: `ribbon`, `zone-places`, `zone-objects`, `tabs`, `sidebar-views`, `sidebar-content`, `needs-first`, `main`, `titlebar`), Klicks und Tasten bis zum Ziel. „Aufgabe überspringen“ zählt als nicht erreicht. Die Ergebnisse stehen als JSON in der Leiste zum Kopieren und bleiben nur im `localStorage` des Browsers; „Zurücksetzen“ und „Ergebnisse leeren“ löschen sie. Variante wechseln setzt die laufende Aufgabe neu auf.

Kürzeste Wege aus Runde 1, per Skript in Chromium ohne Fenster nachgeklickt, nicht von Hand (Klicks je Aufgabe 1–8): Heute 1·2·2·1·1·1·1·2, A 1·2·2·2·1·1·1·2, B 2·2·2·2·1·1·1·2, D 2·2·2·2·1·1·1·2. Seit Runde 2 klappt in D der gewählte Bereich nur noch die Leiste ein und aus; die Wege von D sind danach nicht neu gezählt. `PRODUCT.md` liegt im Dateibaum weit unten (etwa Zeile 31); „Datei suchen“ filtert jetzt in allen Varianten (Teilwort, Groß- und Kleinschreibung egal, Treffer mit Pfad). Ob Strg+Umschalt+S, E und A in Edge bei der App ankommen, ist nicht geprüft.

## Daten

- **Echt:** die Bereiche unter `.scratch/` als Features mit ihrer Ticketzahl (Dateien in `issues/`, Stand 14. Dezember 2026), die oberste Ebene der Dateien dieses Repos, die Worktrees `feature/sidepanel-redesign`, `feature/native-agent-sessions`, `codex/wave-a-stabilisierung` und der Hauptordner `main`, die Clickdummys unter `.scratch/*/prototype/` als Prototypen im Studio, die Texte aus `PRODUCT.md`.
- **Erfunden:** alle Sessions, ihr Status und ihre letzte Aktivität (Reihenfolge ohne Gruppierung), Inbox-Nachrichten, Workflows und Läufe, offene Rückmeldungen im Studio.
- **Datensätze** (`#data=10|30|60`): klein (9 Sessions), 10, 30 (wie EXP-03: 30 Sessions in 6 Features, 4 Worktrees, 2 laufende Workflows) und 60 (alle Bereiche mit Tickets, lange Namen).
- **Dateisuche:** `&q=spec` (30 Treffer), `&q=xyz` (keiner passt).
- **Sessions in D:** `&group=flat` ohne Gruppierung, `&filter=needs-you,running` (Status: `needs-you`, `running`, `free`, `ended`), `&menu=filter` öffnet das Menü.
- **Grenzfälle:** `&empty=inbox`, `&empty=workflows` (oder beides, `&empty=inbox,workflows`), `&long=1` lange Namen, `&dot=1` Baumzeile nur mit Punkt statt Statuswort (A-16 aus EXP-04).

## Wörter

Aus dem Katalog `src/shared/i18n/de/`: Keine Datei passt., Neuer Worktree, Work, Dateien, Worktrees, Studio, Sessions, Workspace, Alle Sessions, Feature Backlog, Inbox, Workflows, Prototypen, Filtern, Alle zuklappen, Datei suchen, Ohne Ticket, „n beendet“, die vier Statuswörter **braucht dich**, **frei**, **läuft**, **beendet** (der Auftrag nannte „bereit“; Katalog und Glossar sagen „frei“), „1 braucht dich / 2 brauchen dich“, „1 läuft / 2 laufen“, „n offen“, „n neu“, Braucht dich, Filter aktiv, Filter löschen, Status, Keine Sessions mit diesem Status., im Feld, Weitere Unterhaltungen, Alles erledigt, Noch keine Workflows in diesem Projekt., Läuft, Abgeschlossen, Wartet, Hauptordner, sauber.

**Neue Wörter**, die es im Katalog noch nicht gibt: „n Features“ (Ribbon, ausgeklappt), „Bereiche“ (Name der Ribbon), „Leiste ausklappen“, „Leiste einklappen“, „Einstellungen“ (Ribbon), „Antworten“, „Läufe“ (Überschrift auf der Seite Workflows), „n Tickets“, „n Schritte“, „Zustand“, „Besitzer“, „Basis“, „Session“, „Feature“ und „Inbox“ als Art in der Liste C, „Orte“ (Name der Ortsliste für Vorleser), „Anzeige“, „Gruppiert“, „Ohne Gruppierung“ (Menü Filtern).

## Was geschrieben würde

Die Leiste **Prototyp** zeigt, was die App speichern würde: `sidebarTabs` je Ordner (Heute und A), `sidebarPlace` (B), `sidebarArea`, `ribbonExpanded` und `sessionTreeGrouping` (D), `sidebarOpen`, die Antwort in der Inbox als neue Datei unter `.minimap/chats/`. Im Browser gemerkt (`localStorage`, „Zurücksetzen“ löscht es): der Reiter je Variante, der Ort in B, der Bereich, die Breite der Ribbon und die Anzeige der Sessions in D, die Testergebnisse. Der Filter nach Status gilt wie in der App (`stores/session-filters.ts`) nur für das Fenster und wird nicht gemerkt. Eine Adresse mit `#…` geht vor.

## Adressen für Bildschirmfotos

Ohne Adresse: D. `#v=d`, `#v=d&ribbon=open`, `#v=d&data=60`, `#v=d&data=60&ribbon=open`, `#v=d&place=files` (Bereich Dateien, gleich `#v=d&at=files`), `#v=d&at=files&q=spec` (Dateisuche), `#v=d&closed&at=sessions&place=sessions` (Seitenleiste eingeklappt), `#v=d&drawer&at=sessions` (Schublade, nur unter 760 px sichtbar), `#v=d&at=worktrees`, `#v=d&at=sessions&place=sessions` (Sessions gruppiert), `#v=d&at=sessions&place=sessions&group=flat` (ohne Gruppierung), `#v=d&at=sessions&place=sessions&menu=filter` (Menü offen), `#v=d&at=sessions&place=sessions&filter=needs-you,running` (gefiltert), `#v=d&at=sessions&place=sessions&data=60` und `…&data=60&group=flat` (60 Sessions), `#v=d&drawer&at=sessions&place=sessions&data=60&filter=needs-you,running&menu=filter` (schmal, Menü über der Schublade), `#v=ist`, `#v=a`, `#v=a&c=1`, `#v=b`, `#v=a&drawer`, `#v=ist&tab=explorer|worktrees|studio`, `#v=a&tab=explorer`, `#v=b&at=inbox&place=inbox`, `#v=d&at=workflows&place=workflows`, `#v=d&ribbon=open&at=studio&place=studio&studio=epics`, `#v=a&place=sessions&data=30`, `#v=a&place=backlog`, `#v=a&place=file:PRODUCT.md`, `#v=a&place=session:s2`, `#v=b&at=worktrees&place=worktree:w-nas`, `#v=a&place=run:r1`, `#v=a&empty=inbox,workflows&place=inbox`, `#v=a&dot=1&data=30`, `#v=a&test` (Testmodus), `&panel` öffnet die Leiste **Prototyp**.

## Entscheidungen

1. **D „Ribbon“ gewählt** (Produktverantwortlicher, 14. Dezember 2026). D ist die Vorgabe des Clickdummys; Heute, A und B bleiben nur für den Vergleich im Testmodus.
2. **Zählregel:** Amber zählt nur, was du beantwortest: Sessions, die dich brauchen, und Einträge der Inbox, die dich brauchen. Das Feature Backlog zeigt keine amberfarbene Zahl (ausgeklappt neutral „n Features“, in der Liste der Seitenleiste die Ticketzahl oder „n läuft“), Workflows zeigen „n läuft“ in Blau als Wort. Die Zahl in der Titelzeile ist die Summe der Ribbon-Zahlen; per Skript aus dem DOM geprüft für 9, 10, 30 und 60 Sessions (3 = 2 + 1, 3 = 2 + 1, 6 = 4 + 2, 9 = 7 + 2) und nach einer Antwort in der Inbox. Gilt auch für die Ortszeilen in A und B; „Heute“ bleibt wie die App.
3. **Gewählter Bereich klappt um:** Ein Klick auf den gewählten Bereich klappt die Seitenleiste ein und aus (unter 760 px: die Schublade), wie die Aktivitätsleiste in VS Code. Ein anderer Bereich öffnet sich und klappt die Seitenleiste aus. Einen Rücksprung zur Seite des Bereichs gibt es nicht mehr.

4. **Vorschlag: Sessions-Baum wie die App** (Abgleich mit `session-tree.ts` und `SessionTreeRow.vue`, 14. Dezember 2026): je Ebene braucht dich vor läuft vor frei; ein Feature ohne eigene Sessions mit nur einem Ticket zeigt keine Überschrift, sondern „Feature › NN Titel“; leise hinter dem Titel „· im Feld“, wenn die Session in einem Feld steht.
5. **Vorschlag: Filtern als Knopf mit Menü.** Die Zeile „Filtern“ über dem Baum entfällt in D. Der Knopf steht im Kopf zwischen Plus und Alle zuklappen und öffnet ein Menü wie `TicketStatusMenu.vue`: „Status“ als `menuitemcheckbox` (keins gewählt = alle, Zahl je Status), bei gesetztem Filter „Filter löschen“. Gesetzt heißt: Symbol in Akzentfarbe, „Filter aktiv“ im Namen des Knopfs und als Chip unter dem Kopf auf der Linie bei 16 px. Wer „beendet“ wählt, sieht die beendeten gleich, ohne Zeile „n beendet“.
6. **Vorschlag: Anzeige im selben Menü** („Anzeige“: Gruppiert / Ohne Gruppierung, `menuitemradio`), weil die App „Gruppieren“ heute schon unter „Filtern“ führt (`SessionFilters.vue`) und der Kopf so bei drei Knöpfen bleibt. Ohne Gruppierung: eine Liste, braucht dich vor läuft vor frei, darin die jüngste Aktivität zuerst, die beendeten als „n beendet“ am Ende; leise hinter dem Titel „Feature › Ticketnummer“ wie „· im Feld“ (Muster `in-field-label`), nur wenn es ganz in die Zeile passt, sonst entfällt es; ohne leere Pfeilspalte, also auf der Linie bei 16 px. Gemerkt je Ordner als `sessionTreeGrouping`.

## Offen

- Der Testmodus hat nach Aufgabe 8 „Erneut starten“ und „Testmodus beenden“; ein Wechsel der Variante beginnt wieder bei Aufgabe 1.
- C zeigt höchstens vier Einträge, danach „+n“ ohne Ziel. Ob „+n“ das Raster mit Filter „braucht dich“ öffnet, ist nicht entschieden.
- Baumzeilen von Überschriften zeigen eingeklappt wie heute nur einen Punkt ohne Wort (Ausnahme aus sessions/42); die Session-Vorschau unter einem Worktree ebenso.
- Die Seite Feature Backlog zeigt je Feature weiter „n braucht dich“ in Amber wie die App heute (FeatureRow.vue); ob die Zählregel auch dort gilt, ist nicht entschieden.
- Die Symbole von Workspace (geteiltes Fenster) und Feature Backlog (Spalten) sehen sich ähnlich.
- Die Studio-Seite zeigt ohne gewählten Prototyp eine Liste, damit A und B das Studio ohne Leiste erreichen; in der App gibt es diese Liste noch nicht.
- Ob Strg+P, Strg+Umschalt+S, E und A in Edge bei der App ankommen, ist nicht geprüft.
- Das Menü Filtern zeigt nur den Status. Die App filtert heute auch nach Anbieter, Art und Konto (je eine Auswahl, Status nur einer) und gruppiert nach Anbieter, Art oder Status; ob das ins Menü kommt und ob Status mehrfach wählbar wird, ist offen.
- Bei 252 px Breite passt „Feature › Ticket“ ohne Gruppierung nur hinter kurze Titel (etwa „Review 4 · Git“); ob die Zeile dafür das Statuswort kürzt oder der Hinweis ganz wegfällt, ist offen.
- Gruppiert stehen bei 60 Sessions nur drei von sieben, die dich brauchen, im ersten Bild; ohne Gruppierung alle sieben. Ob gruppiert auch Features mit „braucht dich“ nach oben rücken, ist nicht entschieden.
