# Prüffluss ausprobieren

[Clickdummy öffnen](clickdummy.html). Die Datei läuft direkt in einem Desktop-Browser. Sie nutzt den Grundstock des [Epics-Clickdummys](../../../workflow-board/prototype/epics/clickdummy.html) (Farben, Schriften, Knöpfe, Dialoge, Feature-Zeilen) und das CSS von `TicketDetails.vue`, `ticket-sections.css`, `TicketFooter.vue`, `WorktreeFileRow.vue`, `SidebarViews.vue`, `SessionTile.vue`, `TileFacts.vue`, `TicketLink.vue` sowie den Feldkopf aus `frame/pane-bar.css` und die Diff-Stile aus `git-bar/GitDiffPane.vue` und `GitDiffTable.vue`. Neu ist nur, was das Epic hinzufügt; es ist im CSS mit „NEU“ markiert. Grundlage sind die Entscheidungen Q1–Q22 in [`../../spec.md`](../../spec.md) und die Tickets der Bereiche `verified-delivery`, `aenderungen-pruefen` und `pruefliste`.

**Echt:** die Titel und Kriterien der fünf Tickets (zwei echte aus `sessions` und `worktree-management`, drei aus diesem Epic) und im Datensatz „Dieses Repo“ alle 290 offenen Tickets, die am 14.12.2026 in „Verify“ standen, mit Wartezeit seit ihrem letzten Commit. **Erfunden:** Belege, Diffs, Worktrees, Sessions und das Review-Urteil. Nichts wird gespeichert.

## Zum Durchklicken

1. **Prüfliste:** Feature Backlog, Abschnitt „Zu prüfen“, die älteste Wartezeit zuerst; je Zeile Stand der Belege als Wort, Änderungen und Review-Urteil. Die Seitenleiste zeigt „5 zu prüfen“ an „Feature Backlog“.
2. **Abnahme:** eine Zeile öffnen, am besten „#03 Diff-Ansicht im Feld“. Die Ticket-Details zeigen in „Verify“ den Abschnitt „Abnahme“ statt der Kriterien: Review, Änderungen, Stand, je Kriterium Beleg und Stand („aktuell“, „veraltet“, „ohne Beleg“, „manuell“, „unbekannt“), darunter die Prüfnotizen.
3. **Änderungen prüfen:** „14 Dateien +… −… →“ öffnet das Feld mit Dateiliste und Diff. Datei wechseln mit der Liste, ↑/↓ oder Alt+↑/↓; „Diff | Datei“; „Gesehen“ je Datei; „22 Zeilen“ klappt auf. Über einer Zeile erscheint links ein **+** für eine Prüfnotiz (Strg+Enter speichert, Esc bricht ab). Eine Prüfnotiz in den Ticket-Details springt an ihre Zeile.
4. **Entscheiden:** „Abnehmen“ fragt nach und nennt, was fehlt; „Zurückgeben …“ verlangt einen Grund, übernimmt die ausgewählten Prüfnotizen und bietet „Danach Session starten“ mit der Vorlage „Nacharbeit“ an. Danach steht das Ticket in „Build“ bzw. „Closed“, die Prüfliste ist um eins kürzer.
5. **Sessions:** „Alle Sessions“; Sessions, deren Ticket in „Verify“ steht, tragen den Chip „zur Prüfung“ (beendete nicht). Der Chip öffnet das Ticket.

Die Leiste **Prototyp** oben rechts schaltet die Daten („Dieses Repo“, „Nichts zu prüfen“) und die Randfälle für #03 (neuer Commit, offene Änderungen, ohne Review, ohne Worktree, Basis unbekannt, veraltete Prüfnotiz, eine Session braucht dich) und zeigt, was in welche Datei geschrieben würde.

Direkt in einen Zustand springen (auch für Bildschirmfotos): `#real` (290 Tickets), `#empty`, `#view=sessions`, `#ticket=aenderungen-pruefen/03`, `#ticket=aenderungen-pruefen/03&diff=0`, `#ticket=aenderungen-pruefen/03&diff=3&note=12` (Prüfnotiz im Entwurf), `#ticket=aenderungen-pruefen/03&diff=12` (zu groß), `#ticket=aenderungen-pruefen/03&dialog=return`, `#ticket=aenderungen-pruefen/03&dialog=accept`, `#ticket=aenderungen-pruefen/03&commit`, `#ticket=aenderungen-pruefen/03&open&diff=14`, `#ticket=aenderungen-pruefen/03&nowt`, `#ticket=sessions/54`, `&panel` öffnet die Leiste.

## Fragen an Runde 1

Was der Clickdummy entscheidet, ohne dass die Spec es sagt:

1. **Abnahme ersetzt die Kriterien.** In „Verify“ stehen die Kriterien nur noch im Abschnitt „Abnahme“, mit Beleg; außerhalb wie heute.
2. **„braucht dich“ geht vor.** An „Feature Backlog“ steht „n zu prüfen“ nur, wenn keine Session dich braucht (dann wie heute „braucht dich“ in Amber). „zu prüfen“ hat keine Statusfarbe.
3. **Stand „manuell“.** Ein Kriterium nur mit manuellem Beleg (ohne Commit) heißt „manuell“, nicht „aktuell“; mit offenen Änderungen „veraltet“.
4. **Chip nur an laufenden und freien Sessions.** Eine beendete Session (etwa die Review) trägt „zur Prüfung“ nicht.
5. **Diff neben den Ticket-Details.** „Änderungen prüfen“ öffnet sich links vom Ticket statt des Boards, damit Kriterien und Diff zugleich sichtbar bleiben. Bei 1280 px bleiben dem Code 648 px. Bis 820 px Feldbreite steht die einklappbare Dateiliste über dem Diff.

Was der Clickdummy zeigt, ohne es zu lösen:

- **Altlast.** In diesem Repo stehen 290 offene Tickets in „Verify“, alle „ohne Belege“ und ohne bekannten Worktree. Die Prüfliste wird dadurch eine lange Reihe gleicher Zeilen. Braucht es einen Weg, sie einmal gesammelt abzunehmen oder auszublenden (etwa „vor dem Epic“), oder ist das ein Aufräumen von Hand?

## Runde 3 ausprobieren

- [Abnehmen](clickdummy.html#ticket=aenderungen-pruefen/03&dialog=accept) zeigt die betroffenen Kriterien als Zahlen und das abweichende Review-Urteil. „Trotzdem abnehmen“ schließt das Ticket.
- [Zurückgeben](clickdummy.html#ticket=aenderungen-pruefen/03&stale&dialog=return) zeigt die vollständigen Notizen. Eine abwählen, Grund eingeben, zurückgeben und im Protokoll prüfen, welche Notiz ins Ticket gelangt. Mit Haken heißt der Knopf „Zurückgeben + Nacharbeit“. Wie bei „Neues Ticket“ ist der Haken im Beispiel gesetzt. [Ohne Session starten](clickdummy.html#ticket=aenderungen-pruefen/03&dialog=return&nostart) zeigt die einfache Rückgabe. Beide Varianten schließen den Dialog sofort.
- [Diff ohne Dateiliste](clickdummy.html#ticket=aenderungen-pruefen/03&diff=0&code) nutzt die Darstellung der Git-Leiste für Beispieldaten. „Dateien“ blendet die Liste wieder ein. Die HTML-Datei liest kein Git und rendert keine Vue-Komponenten.

In Edge bei 1280, 1030 und 700 px die Dialoge geöffnet und den Diff mit Dateiliste angesehen. Durchgeklickt wurden Abnehmen, Zurückgeben mit Notizauswahl, Rückgabe mit und ohne Session, Dateiwechsel, Gesehen, Diff/Datei und eine Notiz an einer entfernten Zeile.

## Geprüft in Runde 1

Bildschirmfotos bei 1280×900, 1030×900 und 700×900 von Prüfliste (klein und 290), Ticket mit Abnahme, Diff mit Prüfnotiz und Entwurf, beiden Dialogen und „Alle Sessions“. `impeccable detect` meldet nur die bekannten Fehlalarme (`#355484`, `#ffc4c6`, gestreifter Balken aus dem Grundstock). Durchgeklickt wurde im Bildschirmfoto-Browser nicht; die Klickwege sind nur im Code und über die Hash-Zustände geprüft.
