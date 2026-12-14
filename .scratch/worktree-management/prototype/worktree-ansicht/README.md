# Worktree-Ansicht ausprobieren

[Clickdummy öffnen](clickdummy.html). Eine Datei, läuft direkt im Desktop-Browser, kein Build. Grundlage ist die [Informationsarchitektur](../../research/worktree-ansicht-redesign/informationsarchitektur.md) mit dem Abschnitt „Entschieden für den Clickdummy (PO, 2026-12-14)“ und das [Dossier](../../research/worktree-ansicht-redesign/dossier.md) (Inhaltsinventar, STORY-01 bis STORY-08).

Gezeigt wird nur diese Bildschirmfamilie: die Seitenleiste mit dem Reiter „Worktrees“ und rechts die Ansicht eines Worktrees oder des Hauptordners. Es gibt kein Board und keinen Startdialog.

## Was echt ist und was erfunden

- **Kopiert aus `src/renderer/src/`:** Tokens, Grundregeln, Knöpfe, `.segmented` (`styles/*.css`), Seitenleiste (`frame/SidePanel.vue`), Reiter (`sessions/WorktreeList.vue`, `WorktreeItem.vue`, `WorktreeMainRow.vue`), Kopf (`WorktreeTop.vue`, `WorktreeMeta.vue`, `overview-top.css`, `styles/pages.css`), Listen (`WorktreeCommitList.vue`, `WorktreeFileRow.vue`, `WorktreeListSection.vue`, `worktree-details.css`), „n beendet“ (`WorktreeEnded.vue`), Kachel (`styles/components.css` `.tile`, `SessionTile.vue`, `TileFacts.vue`), Karte „Neue Session“, Kontextmenü (`ui/ContextMenu.vue`), Rückfragen (`styles/dialogs.css`). Jeder Block nennt im CSS seine Quelle. Rahmen, Titelzeile, Statusleiste, Symbole und Prototyp-Leiste kommen aus dem älteren Clickdummy `../worktrees/`.
- **Wörter:** aus dem Katalog `src/shared/i18n/de/` (Zustände, „n Commits zurück“, „und n weitere“, „Aufräumen · 1 Session läuft“, Menü, Rückfragen). Neu sind „Ticket offen“, „Ticket in Prüfung“ und „Basis von n Worktrees“.
- **Erfunden:** Worktrees, Sessions, Commits, Dateien, Autoren. Die Features gibt es in diesem Repo. Der Hauptordner steht auf `main`. Nichts wird gespeichert.

## Zum Durchklicken

1. **Reiter „Worktrees“:** Die erste Zeile ist der Hauptordner, schmal. Jeder Worktree zeigt dieselben Felder in derselben Reihenfolge wie der Block „Zustand und Schritt“ der Ansicht: Name, Zustand · Besitzer, `Branch ← Basis`, den Schritt als Wort hinter →, dann bis zu zwei Sessions („braucht dich“ zuerst) und „+n“. Ganz unten steht „Zusammengeführt (n)“. ⋯ und Rechtsklick öffnen das Menü mit dem Schritt als erstem Eintrag. Mit ↑/↓, Pos1/Ende, Enter und Umschalt+F10 bedient man die Liste per Tastatur (roving tabindex). Der Schritt steht auch im zugänglichen Namen der Zeile.
2. **Ansicht eines Worktrees, von oben nach unten:** Rückweg (`nav`), Name, die Zeile mit den Faktenwörtern · Besitzer · `Branch ← Basis`, dann der eine Primärknopf mit dem Schritt. Daneben, leise, die Werkzeuge: „Im Explorer öffnen“, „Im Terminal öffnen“, „Pfad kopieren“ und die übrigen Lebenszyklus-Aktionen. Ist ein Schritt gesperrt, bleibt er sichtbar und fokussierbar (`aria-disabled`) und nennt seinen Grund, etwa „Aufräumen · 1 Session läuft“. Darunter folgen „n braucht dich“ (nur wenn es welche gibt), Commits, Geänderte Dateien und Offene Änderungen mit ihrer Zahl. Commits werden nach 10 Einträgen gekürzt, Dateien nach 20; danach steht „und n weitere“. Es folgen die übrigen Sessions und „n beendet“.
3. **Varianten** (Prototyp-Leiste oder `&var=b`): **A** zeigt die Sessions als Raster mit der Karte „Neue Session“ vorn, auch „braucht dich“ als Kachel. **B** zeigt kompakte Zeilen mit Punkt, Statuswort, Titel und Zeit. „Neue Session“ steht dort als normaler Knopf rechts neben „Sessions“.
4. **Schritte ausführen:** „Zusammenführen …“ öffnet die Vorlagenauswahl. „Starten“ legt eine laufende Session an. „Aufräumen“, „Worktree entfernen …“ und „Eintrag entfernen …“ öffnen die Rückfragen der App. Nach der Bestätigung verschwindet der Worktree, und die Ansicht wechselt zum Hauptordner. „Vorbereiten“ protokolliert `npm ci` und nimmt „nicht vorbereitet“ weg. Den neuen Schritt meldet eine höfliche Live-Region. Werkzeuge, Sessions und Dateien schreiben nur ins Protokoll.
5. **Hauptordner:** Er hat eine eigene Form: „Hauptordner“, `main` · „Basis von n Worktrees“ · „offene Änderungen“, die Werkzeuge, die Liste der offenen Änderungen, seine Sessions und „n beendet“. Er hat keinen Schritt, keine Commits, keine geänderten Dateien und keine Liste der Worktrees.
6. **Prototyp-Leiste** (Knopf „Prototyp“ oben rechts): Umschalter A/B, „Viele“, Sprungknöpfe zu jedem Zustand, „Zurücksetzen“ und das Protokoll, was der Hauptprozess täte (Git-Befehle, gestartete Sessions, geöffnete Ordner).

## Schritt je Zustand im Datensatz

| `#worktree=` | Faktenwörter | Schritt |
|---|---|---|
| `running` | 3 Commits voraus · Ticket offen | keiner (tiefer: Zusammenführen …, Worktree entfernen … · 1 Session läuft) |
| `needs-you` | 1 Commit voraus · 4 Commits zurück | keiner |
| `open-changes` | 5 Commits voraus · offene Änderungen · Ticket offen | keiner |
| `done` | 3 Commits voraus · Ticket erledigt · 2 Commits zurück | Zusammenführen … |
| `review` | 4 Commits voraus · Ticket in Prüfung | Zusammenführen … |
| `clean` | sauber | keiner (tiefer: Worktree entfernen …) |
| `unprepared` | sauber · Ticket offen · nicht vorbereitet | Vorbereiten |
| `missing` | fehlt | Eintrag entfernen … |
| `missing-locked` | fehlt · fremd gesperrt | keiner |
| `merged` | zusammengeführt | Aufräumen |
| `blocked-cleanup` | zusammengeführt | Aufräumen · 1 Session läuft (gesperrt) |
| `squash` | zusammengeführt (Squash) | Aufräumen |
| `merged-elsewhere` | zusammengeführt in feature/terminal-felder · Hauptordner auf main | Worktree entfernen … |
| `main` | Hauptordner: main · Basis von 12 Worktrees · offene Änderungen | keiner |

## Hash-Links

- `#worktree=<id>` mit einer ID aus der Tabelle, etwa `#worktree=done`, `#worktree=blocked-cleanup` oder `#worktree=main`. Eine unbekannte ID zeigt den Hauptordner.
- `#stress`: 15 Worktrees, darunter zwei mit sehr langen Namen. `long` hat 34 Commits, 57 Dateien und 9 Sessions, davon eine, die dich braucht, und den Schritt „Zusammenführen …“. `long-dirty` hat 26 offene Änderungen. Kombinierbar, etwa `#stress&worktree=long-dirty`.
- `&var=b`: Variante B (Zeilen), etwa `#worktree=running&var=b`.
- `&panel`: öffnet die Prototyp-Leiste.
- `&menu`: öffnet das Menü ⋯ des gewählten Worktrees, etwa `#worktree=blocked-cleanup&menu`.
- `&dialog=merge|clean-up|remove-worktree|remove-entry`: öffnet die Rückfrage direkt, etwa `#worktree=merged&dialog=clean-up`.
- `#tab=sessions` oder `#tab=explorer` wechselt den Reiter. Ohne Angabe ist „Worktrees“ offen.

## Selbst entschieden (für die Review)

- **Reihenfolge der Faktenwörter:** Fortschritt (n Commits voraus, sauber oder zusammengeführt), offene Änderungen, Ticket, n Commits zurück, nicht vorbereitet. Das folgt der IA und STORY-01 („3 Commits voraus · Ticket erledigt · 2 Commits zurück“). Der Katalog hat heute „Ticket erledigt · n Commits voraus“. Das müsste sich beim Umsetzen ändern.
- **„Ticket offen“** steht als eigenes Wort neben „Ticket erledigt“ und „Ticket in Prüfung“, wenn der Besitzer ein Ticket ist. Bei Zusammengeführten fehlt das Ticketwort.
- **„braucht dich“ steht nach dem Block „Zustand und Schritt“**, wie in der nummerierten Liste der IA. Im Zweck der IA heißt es dagegen: „braucht dich steht immer vor dem Schritt“. Beides trifft im Stress-Worktree `long` aufeinander.
- **„Neue Session“** ist nie primär. In A ist es die Karte vorn im Raster, wie heute. In B ist es ein normaler Knopf neben der Überschrift „Sessions“.
- **Werkzeuge bei „fehlt“:** „Im Explorer öffnen“ und „Im Terminal öffnen“ fallen weg, statt gesperrt ohne Wort dazustehen. „Pfad kopieren“ bleibt. Auch „Neue Session“ fällt weg.
- **„Worktree entfernen …“ eine Ebene tiefer** gibt es bei „sauber“ und „n voraus“ nur ohne offene Änderungen. Laufen Sessions oder braucht eine dich, ist es gesperrt mit Wort („· 1 Session läuft“). Freie Sessions sperren nicht; die Rückfrage nennt sie unter „Wird beendet“, wie in `shared/git/worktree-holds.ts`. „Vorbereiten“ sperrt jede lebende Session. „Zusammenführen …“ eine Ebene tiefer gibt es nur mit Commits voraus.
- **Gesperrter Schritt:** Er bleibt der Primärknopf, gedimmt mit `aria-disabled`. So hat jede Ansicht höchstens einen Primärknopf, und der Grund steht im Knopf.
- **Der Schritt im Reiter** ist ein Wort hinter einem Pfeil, kein Knopf. Den Knopf „Aufräumen“ in der Reiterzeile gibt es nicht mehr; der Schritt liegt im Menü ⋯.
- **Die Zustandszeile im Reiter bricht um,** statt abzuschneiden, und zwar nur zwischen den Angaben; der Punkt bleibt am Wort davor. So bleibt „n Commits voraus“ neben „offene Änderungen“ sichtbar. Dafür wird ein Eintrag höher, 3 bis 6 Zeilen je Worktree.
- **„Weitere Sessions“** heißt die Überschrift über den übrigen Sessions, wenn darüber „n braucht dich“ steht. Sonst heißt sie „Sessions“. Eine Session steht nie in beiden Abschnitten.
- **Weggelassen:** Die heutige Faktenzeile mit Commit, Zeit und Ordner. Der neueste Commit steht oben in der Liste, „Pfad kopieren“ unter den Werkzeugen. Weggelassen sind auch die Zähler der Status über dem Raster.
- **Rückweg „Alle Sessions“** schreibt nur ins Protokoll. Das Raster gehört nicht zu diesem Clickdummy.
- **„Zustand unbekannt“** (F-044) ist nicht im Datensatz.

## Geprüft

- **Screenshots** mit `impeccable shot` bei 1280 und 1030 px, nach der letzten Änderung neu aufgenommen und angesehen: `done`, `merged`, `open-changes`, `main`, `blocked-cleanup`, `#stress`, `running&var=b`, `missing-locked`, `#stress&worktree=long-dirty`. Aus früheren Runden, nur bei 1030 px: `missing`, `merged-elsewhere`, `unprepared`, `needs-you`, `needs-you&var=b&panel`, `blocked-cleanup&menu`, `merged&dialog=clean-up`.
- **Mit Playwright durchgeklickt:**
  - Aufräumen samt Rückfrage
  - gesperrter Schritt: fokussierbar, öffnet nichts
  - Zusammenführen samt Start
  - Vorbereiten
  - „und n weitere“: die Scrollposition bleibt
  - Pfeiltasten und Enter im Reiter, Umschalt+F10
  - Eintrag entfernen

  Die Konsole blieb ohne Fehler.
- **Befund aus dem Stress-Satz:** Das Raster `.worktree-details` hat keine feste Spur. Ein sehr langer Betreff (`nowrap`) schob deshalb Autor, Zeit und auch die Zeilenzahlen der Dateien aus dem Bild. Hier ist `grid-template-columns: minmax(0, 1fr)` ergänzt. Wahrscheinlich hat die App denselben Fehler; in der App nicht geprüft.
- **`impeccable detect`:** meldet nur `border-radius: 5px`. Der Wert ist aus `SidePanel.vue` kopiert, keine Abweichung.
