# 65: Minimaps Datenordner bleibt für alle außer dem Besitzer zu

**What to build:** Eine Funktion im Kern entscheidet, ob ein Pfad in Minimaps Datenordner liegt. Jeder Dateibefehl und jedes Lesewerkzeug, das Minimap einem anderen Aufrufer als dem Besitzer gibt, geht durch sie; ein Regeltest lässt jeden scheitern, der es nicht tut.

**Type:** task

**Blocked by:** –

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 3 · Entscheidungen 84, 86, 267, 278

**Anforderungen:** A3, A11

Der Datenordner ist der Ordner, den `appFiles.file()` nennt (`userData`). Darin liegen auch Schlüssel und Tokens im Klartext ([Liste](../../architecture/research/einordnung/d-profildateien.md#geheimnisse-im-klartext)). Er ist für Agenten erreichbar, wenn die Umgebung über ihm liegt (etwa der Benutzerordner), in ihm liegt oder einen Verweis hinein enthält.

**Die Regel**

- Gesperrt ist der Datenordner selbst und alles darin, auch jede Sicherung (`.corrupt-…`, `session-backup-*`). Es zählt das aufgelöste Ziel. Bei Git zählt der Pfad im Repository, bezogen auf den Hauptordner, auch für einen früheren Stand und eine gelöschte Datei.
- Zwei Ausnahmen, beide geschlossen: der Besitzer (Art `owner`: das Fenster samt vertrauten Erweiterungen, E86) und der Sandbox-Ordner (`SandboxPlace.root`, `src/main/sandbox/place.ts`) mit den Sandboxes und ihren Worktrees. Er liegt nur unter macOS und mit eigenem `--user-data-dir` im Datenordner; die Ausnahme hängt am Pfad, nicht an der Umgebung, damit sich die Systeme gleich verhalten.
- Ein gesperrter Pfad ist für den Aufrufer einer außerhalb seines Ordners. Darum gibt es keinen neuen Grund: `outside` im Datei-Port und an den Werkzeugen, an einer Operation der Grund, mit dem sie einen Pfad nach außen schon abweist (heute `outside-scope`).
- Gefragt wird nur, ob der Aufrufer `owner` ist. Diese Art bringt erst [43](43-das-fenster-ruft-operationen-durch-das-tor-art-owner.md); bis dahin ist jeder Aufrufer des Tors gesperrt, und das Fenster geht nicht durchs Tor.

**Wege, die es heute gibt** (am Code gelesen, 25. Dezember 2026)

| Weg | Stelle |
| --- | --- |
| `read_file`, `list_dir`, `find_files`, `grep`, `view_image` | `folderTools` in `src/main/local-agent/folder-tools.ts`, im Prozess über `turn-tools.ts` |
| `edit_file`, `write_file`, `search` | `src/main/local-agent/write-tools.ts`, `read-tools.ts`; im Chat lokaler Modelle über `ownTools` |
| dieselben Ordnerwerkzeuge im MCP-Server `folder` (Codex) | `src/main/app/mcp-server-mode.ts`, `src/main/adapters/folder-tools/server-run.ts` |
| `open.file`, `open.ticket`, `open.view` mit Ticket, `view.highlight` | `fileIn` in `src/main/agent-api/show/handlers.ts` |
| `files.read` und `files.update` der API v1 aus dem Haupt-Teil einer Nutzer-Erweiterung | `readFile`, `updateFile` in `src/main/ipc/routes/extension-api.ts` |
| Produktmodell für `ecs.*`, an festem Ort in der Umgebung | `src/main/agent-api/ecs/handlers.ts` (`ecsModel`) |
| Dateikopien für eine Interaktionsseite | `src/main/adapters/node-files/interaction-file-copies.ts` |
| Pfade in `view.show` und `view.capture`, dazu das Bild | `src/main/agent-api/view/`; kein Dateiweg, eigenes Kriterium |

Die übrigen MCP-Server (`studio`, `extensions`, `work-contexts`, die Inbox) sind hier nicht gelesen; der Regeltest ordnet auch sie ein. Der MCP-Server `folder` ist ein eigener Prozess mit eigenem Profil (`serverStart` in `src/main/adapters/studio-tool/host.ts`): Fragt er selbst nach `userData`, bekommt er den falschen Ordner. Den richtigen muss ihm der Kern mitgeben, wie heute den Arbeitsordner (`MINIMAP_TURN_FOLDER`).

**Wer die Regel danach ruft:** dateien/93, 94, 96, 97, git/08, 09, 12, 15, 16, 18, sessions/81, 82, 86, 88, agent-inbox/63, agent-harness/11, app-whiteboards/08, 09, whiteboards/12, 13 und erweiterungen/57, dazu jede spätere Operation mit Dateien. 54 wartet auf dieses Ticket und mit ihm die Gruppen; agent-harness/11, das nicht an 54 hängt, nennt es selbst als Blocker. Geteilte Dateien: `src/shared/agent-api/define-operation.ts` mit 38, 39, 42, 44 und 47, das Rezept mit 34, 38 und 54.

## Abnahmekriterien

- [ ] Eine Funktion im Kern beantwortet die Frage für einen Pfad und einen Aufrufer. Es zählt das aufgelöste Ziel, auch hinter einem Verweis; gibt es das Ziel noch nicht, sein tiefster vorhandener Ordner. Groß und Klein, Kurznamen und die Schreibung von Umlauten vergleicht sie wie das Dateisystem. Lässt sich nicht feststellen, wohin ein Pfad führt, gilt er als gesperrt. Dieselbe Funktion sagt ohne Aufrufer, ob ein Ziel zu den persönlichen Whiteboards gehört (`whiteboards/`, `whiteboards-personal.json`, `whiteboard-views.json`, samt Sicherungen); die Whiteboards brauchen das auch für den Besitzer.
  - Prüfung: critical · Unit-Test: der Datenordner selbst, eine Datei, eine Sicherung, ein noch fehlendes Ziel, ein Verweis und eine Kette von Verweisen, ein Nachbar mit gleichem Namensanfang, ein Pfad eines früheren Stands in Git; die Frage nach den persönlichen Whiteboards je Datei; Plattformtest unter Windows und macOS mit anderer Schreibweise · manual
- [ ] Die Funktion antwortet gleich, ob die Umgebung über dem Datenordner liegt, in ihm liegt oder daneben mit einem Verweis hinein. Offen bleiben nur der Besitzer und der Sandbox-Ordner; aus einer Sandbox führt ein Verweis in den übrigen Datenordner nicht hinaus.
  - Prüfung: critical · Test je Lage der Umgebung und je Art von Aufrufer; Test mit einer Sandbox und einem ihrer Worktrees im Datenordner: Lesen, Schreiben und Suchen gehen, ein Verweis zu `whiteboards/` nicht · manual
- [ ] Lesen, Schreiben, Anlegen, Löschen, Verschieben und Kopieren eines gesperrten Pfads antworten mit dem Grund für einen Pfad außerhalb des Ordners, gleich ob es dort etwas gibt, und ändern nichts. Dasselbe gilt für eine Handlung an einem Ordner darüber, die den Datenordner mit träfe, etwa Löschen oder Kopieren.
  - Prüfung: critical · Test je Handlung; Test: vorhandene und fehlende Datei ergeben dieselbe Antwort; Vergleich des Datenordners vorher und nachher · manual
- [ ] Listen, Suchen und Ströme nennen aus dem Datenordner keinen Namen, keinen Pfad, keinen Treffer und keine Zahl, auch nicht den Namen des Datenordners. Ein Verweis hinein erscheint wie ein Verweis nach außen. Liegt der Sandbox-Ordner darin, erscheinen die Dateien unter ihm mit ihrem Pfad.
  - Prüfung: critical · Test je Art der Antwort mit einem eindeutigen Namen und Inhalt im Datenordner, der nirgends vorkommt; Test: Die Angabe „abgebrochen nach …“ zählt gesperrte Treffer nicht mit · manual
- [ ] Alle Wege der Tabelle oben gehen durch die Funktion, bis auf die letzte Zeile. Der Fenster-Teil einer vertrauten Erweiterung liest weiter wie der Besitzer, ihr Haupt-Teil nicht (E86).
  - Prüfung: critical · Test je Werkzeug und Operation, im Prozess und über den MCP-Server `folder` als echter Prozess; Test der API v1 je Teil einer Erweiterung · manual
- [ ] Der MCP-Server `folder` bekommt Datenordner und Sandbox-Ordner der laufenden App vom Kern. Fehlt eine der Angaben oder ist sie nicht lesbar, endet er vor der ersten Antwort, wie heute ohne Arbeitsordner.
  - Prüfung: critical · Test mit dem Server als eigenem Prozess mit eigenem Profil: gesperrt ist der Datenordner der App, nicht sein eigener; Test ohne die Angabe · manual
- [ ] Ein Regeltest führt jede Operation des Katalogs, jedes Werkzeug, das Minimap einem Agenten gibt, jeden MCP-Server und jede Dateimethode der API v1 entweder als „berührt keine Dateien“ oder als „geht durch die Regel“. Er scheitert, wenn ein Eintrag fehlt; wenn einer ohne Dateien einen Zugang zu Dateien oder Git bekommt; und wenn einer mit Dateien keine eigene Probe hat. Dateien berührt, wer sie liest, schreibt, auflistet, sucht, kopiert oder ihren Namen nennt.
  - Prüfung: critical · Der Regeltest mit je einer Gegenprobe: neuer Eintrag ohne Angabe, falsche Angabe „keine Dateien“, Eintrag ohne Probe, ein Weg an der Funktion vorbei · manual
- [ ] Die Probe ist für alle dieselbe: Sie ruft einen Eintrag als jeder andere Aufrufer als der Besitzer gegen eine Umgebung über dem Datenordner, eine darin und eine mit Verweis und scheitert, wenn Name oder Inhalt einer Datei daraus in der Antwort steht oder sich dort etwas ändert. Ein neuer Eintrag ergänzt nur seine Zeile und seine Eingabe.
  - Prüfung: critical · Test der Probe selbst mit einem undichten Eintrag je Art: Inhalt, Name, Änderung · manual
- [ ] `view.show` und `view.capture` haben eine eigene Regel, weil sie zeigen, was der Mensch geöffnet hat, und keinen Pfad entgegennehmen: Zeigt eine Fläche des Fensters eine gesperrte Datei oder ihren Diff, nennen `subject`, `panes` und `text` keinen Namen und keinen Pfad, nur die Art der Fläche. `view.capture` gibt davon kein Bild: Es lehnt mit einem eigenen geschlossenen Grund ab, oder die Fläche fehlt im Bild und steht in `partial`. Das gilt für jede Fläche, die Namen, Vorschau oder Inhalt daraus zeigt (Explorer, Suche, Vorschau, Diff, geteilte Ansicht), und auch, wenn sie erst während der Aufnahme erscheint. Ohne eine solche Fläche antworten beide wie vorher.
  - Prüfung: critical · Test je Operation mit Datei, Diff und geteilter Ansicht, mit `view`, `see` und `control`; Test: Wechsel zwischen Anfrage und Aufnahme ergibt kein Bild davon; Sichtprüfung des Bildes in der laufenden App · manual
- [ ] Der Besitzer und Minimaps eigene Dienste arbeiten wie vorher: Explorer, Vorschau und Suche des Fensters zeigen den Datenordner weiter, und der Kern schreibt seine Daten über seine Ports.
  - Prüfung: standard · Bestehende Tests laufen unverändert; Test: Die Probe als Besitzer liefert Namen und Inhalt · manual
- [ ] `docs/architecture.md` nennt die Regel in der Tabelle „welches Werkzeug prüft welche Regel“; `docs/howto/neue-operation-der-agenten-api.md` sagt, was eine Operation mit Dateien tun muss.
  - Prüfung: standard · Dokumente im Diff; Regeltest der Dokumente · manual

## Nicht abgedeckt

- Ein Agent mit eigenem Terminal oder eigenen Lesewerkzeugen liest, was das Benutzerkonto lesen darf. Das kann Minimap nicht verhindern (E278).
- Was jemand außerhalb von Minimap aus dem Datenordner herauskopiert oder in Git eingecheckt und in einem Worktree ausgecheckt hat, ist am neuen Ort eine gewöhnliche Datei. Dasselbe gilt für einen harten Link.

## Comments

- 2026-12-25: Angelegt nach E278 und dem Rat des Reviews (PLAN79-7 bis 12): eine Sperre an einer Stelle mit Regeltest statt eines Schutzes je Ticket. Schritt 3, ohne Blocker, damit es vor 54 und den Gruppen fertig ist.
- 2026-12-25 (Auslegung, keine neue Entscheidung): „Projekte, die absichtlich darin liegen, wie Sandboxes“ ist hier der Sandbox-Ordner. Einen anderen Ort für Projekte im Datenordner legt Minimap nicht an. Wer dort von Hand einen Ordner öffnet, etwa `extensions/<id>` für eine eigene Erweiterung, arbeitet darin selbst weiter; Agenten kommen über Minimaps Werkzeuge nicht hinein. Soll das anders sein, entscheidet der Nutzer.
- 2026-12-25 (Auslegung): Eine Datei für eine Interaktionsseite gibt der Nutzer einzeln frei. Die Seite gehört aber dem Agenten; eine Datei im Datenordner lässt sich darum nicht freigeben.
- 2026-12-25 (Gegenüberstellung): Was die Kriterien je Ticket vorher verlangten und was jetzt gilt.

| Ticket | Vorher | Nachher |
| --- | --- | --- |
| alle | geschützt: `whiteboards/`, `whiteboards-personal.json`, `whiteboard-views.json` samt Sicherungen (E267) | geschützt: der ganze Datenordner (E278); die Whiteboards liegen darin |
| dateien/93 | Grund wie außerhalb, auch hinter einem Verweis; vier Einträge ohne Namen und Pfad | derselbe Grund, dieselben vier Einträge, Probe je Operation |
| dateien/94 | nichts geschrieben; Löschen eines Ordners darüber abgewiesen; Fassungen geben nichts daraus | bleibt, Probe je Operation; dazu Kopieren und Verschieben |
| dateien/96 | baut die Funktion; drei Dienste ohne Namen, Pfad, Treffer | ruft die Regel an den drei Diensten; Entwürfe `<datei>.<pid>.<n>.tmp` sind mit erfasst (PLAN79-12) |
| dateien/97 | Ergebnis, Momentaufnahme und Änderung; Verweis, der im Strom entsteht | bleibt, Probe je Operation und Strom |
| git/08, 09, 12 | keine Namen, kein Patch, früherer Stand; Grund statt Wirkung; nichts ans Modell | bleibt, Probe je Art |
| git/15, 16 | kein Kriterium (PLAN79-9) | keine Art überschreibt oder löscht dort etwas |
| git/18 | kein Kriterium (PLAN79-9) | Vorbereiten kopiert nichts daraus; Aufräumen löscht nichts daraus |
| sessions/81 | kein Name in `native.folderFiles` | bleibt |
| sessions/82, 86, 88 | kein Kriterium (PLAN79-8) | Lesen, Übergeben und Vormerken abgewiesen |
| agent-inbox/63 | Kopie abgewiesen mit `outside` | bleibt |
| agent-harness/11 | Verweis abgewiesen, nichts zugestellt | bleibt |
| app-whiteboards/08, 09 | bei einer Umgebung über dem Profil alles darin gesperrt, bei einer darin nur die persönlichen Whiteboards; Sandbox offen | eine Regel für beide Lagen, Sandbox offen; auch der Besitzer erreicht hier wie vorher kein persönliches Whiteboard (PLAN79-11) |
| whiteboards/12, 13 | jeder Weg zu einem Pfad mit `scope: project`; `view.capture` ohne persönlichen Bereich | Pfade über die Regel, Sandbox offen, für den Besitzer wie vorher kein persönliches Whiteboard; `view.capture` bleibt, `view.show` kommt dazu (PLAN79-10) |
| erweiterungen/57 | eigene Antwort des Hosts „liegt im Profil“, Sandbox gesperrt | der Host reicht die Antwort der Regel durch, Sandbox offen (PLAN79-7) |
