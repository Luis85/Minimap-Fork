# Linke Seitenleiste neu ausprobieren

[Clickdummy öffnen](clickdummy.html). Eine Datei ohne Build, läuft direkt in einem Desktop-Browser. Farben, Schriften, Knöpfe, Titelzeile, Statusleiste und Seitenleiste sind aus der App kopiert (`styles/tokens.css`, `base.css`, `buttons.css`, `utilities.css`, `components.css`, `pages.css`, `sessions/status.css`, `TitleBar.vue`, `FolderSwitcher.vue`, `TitleAttention.vue`, `EnvironmentView.vue`, `EnvironmentStatusBar.vue`, `SidePanel.vue`, `SidebarViews.vue`, `SessionTree.vue`, `SessionTreeRow.vue`, `ExplorerSearchHeader.vue`, `FileExplorer.vue`, `WorktreeList.vue`, `WorktreeItem.vue`, `StudioPanel.vue`). Jeder Block nennt seine Herkunft im Kommentar. Symbole kommen aus `AppIcon.vue`; neu gezeichnet im selben Strich sind nur Inbox, Workflows und Studio.

Grundlage: das Dossier [`../../research/seitenleiste-links/dossier.md`](../../research/seitenleiste-links/dossier.md), Abschnitt „Informationsarchitektur-Vorschlag für den Klick-Dummy“, und die Experimente EXP-03, EXP-04 und EXP-07.

## Varianten

Umschalten in der Leiste **Prototyp** (oben rechts) oder über die Adresse `#v=ist|a|b|d`.

- **Heute (`ist`):** Reiter „Work | Dateien | Worktrees | Studio“. In „Work“ die Zeilen Workspace, Alle Sessions, Feature Backlog, Workflows (mit laufenden Läufen darunter) und Inbox, dann der Session-Baum.
- **A „Zwei Zonen“ (`a`, Empfehlung der Recherche):** oben immer die Orte Workspace, Alle Sessions, Feature Backlog, Inbox, Workflows, Studio mit Zähler als Wort; darunter Reiter nur für Objektbäume „Sessions | Dateien | Worktrees“. Schalter **C „Braucht dich zuerst“** (`&c=1`) setzt eine kurze Liste darüber.
- **B „Orte oben, Inhalt folgt dem Ort“ (`b`):** eine Liste mit acht Orten ohne Umschalter; darunter steht, was zum gewählten Ort gehört (Felder, Session-Baum, Features, Inbox, Workflows, Worktrees, Dateien, Prototypen).
- **D „Ribbon“ (`d`, Vorschlag des Produktverantwortlichen):** eine schmale Symbolleiste ganz links als Hauptnavigation. Ein Bereich wechselt den Inhalt der Seitenleiste und, wo es eine gibt, die Seite im Hauptbereich. Unten Einstellungen und Aus- und Einklappen (gemerkt im Browser, `&ribbon=open`). Eingeklappt steht neben dem Symbol nur eine amberfarbene Zahl; das Wort steht dann in der Titelzeile („3 brauchen dich“) und im Namen des Knopfs. Ausgeklappt steht das Wort unter dem Namen. Ein Klick auf den gewählten Bereich führt zurück zu seiner Seite; steht seine Seite schon da, klappt er die Seitenleiste ein und wieder aus (wie die Aktivitätsleiste in VS Code). Das stand nicht im Auftrag. Dateien und Worktrees haben keine eigene Seite.

## Zum Durchklicken

1. In jeder Variante: Session im Baum öffnen, Feature Backlog, Inbox (Antworten schreibt eine Nachricht, der Zähler sinkt), Workflows und den laufenden Lauf, Studio und einen Prototyp, eine Datei (`PRODUCT.md`), einen Worktree.
2. Titelzeile: Seitenleiste ein- und ausklappen, Zurück und Vor (auch Alt+← und Alt+→).
3. Kürzel: Strg+Umschalt+E Dateien, Strg+Umschalt+S Sessions (beide mit Fokus im Baum), Strg+Umschalt+F Feature Backlog (nicht in „Heute“), Strg+Umschalt+A die nächste Session, die dich braucht.
4. Tastatur: Pfeiltasten in Reitern (links, rechts), Bäumen und Listen (hoch, runter; rechts und links klappen), in der Ribbon hoch und runter mit rovendem Tabindex, Enter öffnet.
5. Fenster unter 760 px: Die Seitenleiste wird zur Schublade (Knopf in der Titelzeile, Escape schließt). In D bleibt die Ribbon stehen, eingeklappt; Dateien und Worktrees öffnen die Schublade, die anderen Bereiche die Seite.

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

Kürzeste Wege, per Skript in Chromium ohne Fenster nachgeklickt, nicht von Hand (Klicks je Aufgabe 1–8): Heute 1·2·2·1·1·1·1·2, A 1·2·2·2·1·1·1·2, B 2·2·2·2·1·1·1·2, D 2·2·2·2·1·1·1·2. In allen Varianten liegt `PRODUCT.md` im Dateibaum weit unten (etwa Zeile 31); „Datei suchen“ ist nur angedeutet und sucht nicht. Ob Strg+Umschalt+S, E und A in Edge bei der App ankommen, ist nicht geprüft.

## Daten

- **Echt:** die Bereiche unter `.scratch/` als Features mit ihrer Ticketzahl (Dateien in `issues/`, Stand 14. Dezember 2026), die oberste Ebene der Dateien dieses Repos, die Worktrees `feature/sidepanel-redesign`, `feature/native-agent-sessions`, `codex/wave-a-stabilisierung` und der Hauptordner `main`, die Clickdummys unter `.scratch/*/prototype/` als Prototypen im Studio, die Texte aus `PRODUCT.md`.
- **Erfunden:** alle Sessions und ihr Status, Inbox-Nachrichten, Workflows und Läufe, offene Rückmeldungen im Studio.
- **Datensätze** (`#data=10|30|60`): klein (9 Sessions), 10, 30 (wie EXP-03: 30 Sessions in 6 Features, 4 Worktrees, 2 laufende Workflows) und 60 (alle Bereiche mit Tickets, lange Namen).
- **Grenzfälle:** `&empty=inbox`, `&empty=workflows` (oder beides, `&empty=inbox,workflows`), `&long=1` lange Namen, `&dot=1` Baumzeile nur mit Punkt statt Statuswort (A-16 aus EXP-04).

## Wörter

Aus dem Katalog `src/shared/i18n/de/`: Work, Dateien, Worktrees, Studio, Sessions, Workspace, Alle Sessions, Feature Backlog, Inbox, Workflows, Prototypen, Filtern, Alle zuklappen, Datei suchen, Ohne Ticket, „n beendet“, die vier Statuswörter **braucht dich**, **frei**, **läuft**, **beendet** (der Auftrag nannte „bereit“; Katalog und Glossar sagen „frei“), „1 braucht dich / 2 brauchen dich“, „1 läuft / 2 laufen“, „n offen“, „n neu“, Braucht dich, Weitere Unterhaltungen, Alles erledigt, Noch keine Workflows in diesem Projekt., Läuft, Abgeschlossen, Wartet, Hauptordner, sauber.

**Neue Wörter**, die es im Katalog noch nicht gibt: „Bereiche“ (Name der Ribbon), „Leiste ausklappen“, „Leiste einklappen“, „Einstellungen“ (Ribbon), „Antworten“, „Läufe“ (Überschrift auf der Seite Workflows), „n Tickets“, „n Schritte“, „Zustand“, „Besitzer“, „Basis“, „Session“, „Feature“ und „Inbox“ als Art in der Liste C, „Orte“ (Name der Ortsliste für Vorleser).

## Was geschrieben würde

Die Leiste **Prototyp** zeigt, was die App speichern würde: `sidebarTabs` je Ordner (Heute und A), `sidebarPlace` (B), `sidebarArea` und `ribbonExpanded` (D), `sidebarOpen`, die Antwort in der Inbox als neue Datei unter `.minimap/chats/`. Im Browser gemerkt (`localStorage`, „Zurücksetzen“ löscht es): der Reiter je Variante, der Ort in B, der Bereich und die Breite der Ribbon in D, die Testergebnisse. Eine Adresse mit `#…` geht vor.

## Adressen für Bildschirmfotos

`#v=ist`, `#v=a`, `#v=a&c=1`, `#v=b`, `#v=d`, `#v=d&ribbon=open`, `#v=d&data=60`, `#v=d&closed` (Seitenleiste eingeklappt), `#v=a&drawer` (Schublade, nur unter 760 px sichtbar), `#v=ist&tab=explorer|worktrees|studio`, `#v=a&tab=explorer`, `#v=b&at=inbox&place=inbox`, `#v=d&at=workflows&place=workflows`, `#v=d&ribbon=open&at=studio&place=studio&studio=epics`, `#v=a&place=sessions&data=30`, `#v=a&place=backlog`, `#v=a&place=file:PRODUCT.md`, `#v=a&place=session:s2`, `#v=b&at=worktrees&place=worktree:w-nas`, `#v=a&place=run:r1`, `#v=a&empty=inbox,workflows&place=inbox`, `#v=a&dot=1&data=30`, `#v=a&test` (Testmodus), `&panel` öffnet die Leiste **Prototyp**.

## Offen

- Der Testmodus hat nach Aufgabe 8 „Erneut starten“ und „Testmodus beenden“; ein Wechsel der Variante beginnt wieder bei Aufgabe 1.
- C zeigt höchstens vier Einträge, danach „+n“ ohne Ziel. Ob „+n“ das Raster mit Filter „braucht dich“ öffnet, ist nicht entschieden.
- D: Ob die Ribbon unter 760 px stehen bleibt oder in die Schublade wandert, ist nicht entschieden; hier bleibt sie stehen.
- Baumzeilen von Überschriften zeigen eingeklappt wie heute nur einen Punkt ohne Wort (Ausnahme aus sessions/42); die Session-Vorschau unter einem Worktree ebenso.
- Ausgeklappt steht das Wort in D unter dem Namen, nicht daneben; daneben passt es bei 170 px nicht.
- Sessions und Feature Backlog zählen dieselben Sessions: Die Zahlen neben den Symbolen (2, 2, 1) ergeben mehr als „3 brauchen dich“ in der Titelzeile.
- Workflow-Läufe sind neutral gesetzt, Blau bleibt dem Session-Status.
- Die Seite Studio zeigt ohne gewählten Prototyp eine Liste, damit A und B das Studio ohne Leiste erreichen; in der App gibt es diese Liste noch nicht.
