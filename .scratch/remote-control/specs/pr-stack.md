# Vom Chat zum PR-Stack

Entwurf vom 26.12.2026 für [Remote Control #372](https://github.com/MichaelKayos/Minimap/pull/372). Wer im Chat eine Idee festhält, kann daraus direkt einen Draft-PR anlegen. Der PR wird selbst zum Ausgangspunkt für weitere Änderungen.

## Ein Baum, zwei Ansichten

Der erste Chat ist die Wurzel. Ein Zettel steht für einen Chat oder einen PR und trägt einen kurzen Kerngedanken. Die Unterhaltung öffnet sich erst beim Antippen. [Clickdummy und Beispieldaten](../prototype/pr-stack/README.md) setzen die Entscheidungen 1–4 im [Bereich Remote Control](../spec.md) um.

**Beispiel.** „Wie kann ich vom Handy aus ein ganzes Projekt steuern?“ führt zu #372. Daraus entstehen ein Gespräch über die Navigation und #384 für den Server. Aus #384 entwickeln sich die Frage nach der Kopplung und #383 für den Watcher. Im Watcher wird der Gedanke zur Kopplung wieder wichtig. Ein Querverweis führt dorthin, ohne einen zweiten Zettel anzulegen.

| Beziehung | Frage | Darstellung |
| --- | --- | --- |
| Herkunft | Wo entstand der Gedanke? | Genau ein Vorgänger je Zettel außer dem ersten Chat. Die Linie in beiden Ansichten und der Pfad oben folgen dieser Herkunft. |
| PR-Stack | Worauf baut der Code jetzt auf? | In der geöffneten Ansicht führen die anklickbaren PR-Nummern über die aktuelle Git-Basis bis zum betrachteten PR. Chats werden dabei übersprungen. |
| Querverweis | Welcher andere Gedanke hilft hier weiter? | Ein Link in beide Richtungen. Er ändert weder Vorgänger noch Branch. Zurück führt zum zuvor geöffneten Zettel. |

Die Querverweise sind ein Designvorschlag. Die Hauptansicht zeigt keine kreuzenden Linien für sie. Beim Zusammenführen mehrerer Gespräche behält der neue Zettel einen sichtbaren Ausgangspunkt. Alle weiteren Quellen bleiben als Verweise mit ihrer jeweiligen Antwort erhalten. Welcher Ausgangspunkt beim Zusammenführen gewählt wird, ist noch offen.

### Liste und Karte

Die Liste ist der Einstieg auf dem Handy. Der Pfeil am Zettel klappt den Zweig ein oder aus. Die eingerückte Spur zeigt die Folge der Gedanken. Bei großer Tiefe begrenzt die Liste die Einrückung, der Pfad oben bleibt vollständig erreichbar. Über „Pfad“ ist der erste Chat von jeder Ebene aus erreichbar.

Die Karte zeigt dieselben Zettel von oben nach unten. Der erste Folge-PR liegt möglichst unter seinem Vorgänger, weitere Abzweigungen liegen daneben. Die markierte Linie führt vom ersten Chat zur Auswahl. Die Karte lässt sich mit einem Finger oder der Maus verschieben und mit zwei Fingern, Mausrad oder Tasten zoomen. „Alles zeigen“ passt den gesamten Baum ein. Bei wenig Platz bleiben Kurztitel und PR-Nummern. „Zur Auswahl“ holt den Kerngedanken wieder in lesbarer Größe zurück. Das Verschieben verändert nur den Ausschnitt.

### A10 · Den Weg zum aktuellen Gedanken nachvollziehen

Die Herkunft beantwortet „Wie ist dieser Gedanke entstanden?“. Der Verlauf der zuletzt geöffneten Zettel beantwortet „Wo war ich eben?“. Beides bleibt getrennt vom aktuellen PR-Stack.

**Beispiel mit sieben Stationen.** Im ersten Chat geht es um „Minimap unterwegs“. Daraus folgen Remote Control (#372), Server (#384), Watcher (#383), Backlog (#387), PR-Stack (#385) und das Gespräch „Querverweise“. Der Querverweis zur Sitemap (#386) ist ein Sprung. Er fügt keine Station in die Herkunft ein.

- Über Liste und Karte stehen der erste Chat, die aktuelle Auswahl und die Anzahl der Zettel im Pfad. Verschieben oder Zoomen ändert diese Auswahl nicht. Auch der Kopf des geöffneten Zettels bietet „Pfad“.
- „Pfad“ zeigt alle Stationen in Leserichtung mit Nummer, Typ, Titel und Kerngedanken. Start und Ziel bleiben beim Scrollen im Kopf sichtbar. „Hier bist du“ markiert den aktuellen Zettel. Eine Station öffnet ihre Unterhaltung. „Zurück zu …“ führt zum zuletzt betrachteten Zettel, auch nach einem Querverweis.
- Die Karte nummeriert den Weg ab 1. „Nur Pfad“ blendet alle anderen Zweige aus und passt den Weg ein. „Alle Zweige“ bringt den Kontext zurück. Die Herkunft und die Auswahl bleiben bei beiden Aktionen erhalten.
- Während der Eingabe eines neuen Zettels ist der Pfad des Ausgangszettels lesbar. Ein Wechsel zu anderen Stationen ist in dieser Vorschau gesperrt, damit der Entwurf nicht versehentlich seine Basis wechselt.
- Die Nummern sind Positionen im jeweiligen Pfad. Sie ersetzen weder stabile Kennungen noch PR-Nummern. Verweise und neue Git-Ziele ändern diese Reihenfolge nicht.

### Ein Gedanke wird zum nächsten

1. Einen Zettel öffnen. Die Ansicht zeigt die zugehörige Unterhaltung, Herkunft, Abzweigungen und Verweise. Beim PR sind eigener Branch und aktuelle Basis getrennt beschriftet.
2. „Chat abzweigen“ eröffnet ein Seitengespräch. „PR erstellen“ beziehungsweise „PR abzweigen“ zeigt die Vorschau aus A2. Die Übernahme fügt ein Kind ein, hebt es hervor und lässt den bisherigen Verlauf unverändert.
3. Der Chat eines PRs gehört zu diesem Zettel. Erst ein eigener Gesprächszweig erzeugt einen weiteren Chat-Zettel. Einzelne Antworten sind mögliche Ansatzpunkte, aber keine eigenen Zettel.
4. Über einen Querverweis wechseln und über „Zurück“ wiederkehren. Ein Wechsel zwischen Liste und Karte behält die Auswahl. Die Ansicht klappt nötigenfalls den Pfad zur Auswahl auf.

### Lesemodell für die Umsetzung

Eine stabile Kennung je Zettel, die Kennung des ersten Chats, der direkte Vorgänger mit optionaler Antwort-ID und der Kerngedanke reichen für die Herkunft. PRs tragen zusätzlich eine lokale PR-ID und, soweit vorhanden, Repository und externe Nummer. Eine neue Git-Basis ändert nur den Stack. Unbekannte oder gelöschte Quellen werden gekennzeichnet. Die App erfindet keine Unterhaltung. Bei externen PRs ohne Chat ist zu klären, wie die erste tatsächliche Unterhaltung als Wurzel zugeordnet wird.

Die Baumabfrage liefert die Zusammenfassungen und Verweise. Der Client lädt die Unterhaltung erst beim Öffnen unter erneuter Rechteprüfung. Gesperrte Ziele verraten weder Titel noch Inhalte. Querverweise sind eigene Beziehungen zwischen zwei Kennungen. Zyklen in den Verweisen sind erlaubt, Baum- und Git-Pfade brechen bei wiederholten Kennungen ab.

## Auf dem Handy

**A1 · Im Chat.** Neben „Abzweigen“ steht „PR erstellen“. Am Eingabefeld gilt der aktuelle Stand des Gesprächs, an einer Antwort der Stand bis zu dieser Antwort. Der bisherige Chat bleibt offen und unverändert. „Abzweigen“ erzeugt weiterhin nur einen Chat.

**A2 · Vor dem Anlegen.** Ein Blatt zeigt Titel, bearbeitbare Kurzbeschreibung, Repository samt Sichtbarkeit, Basis und neuen Branch. Ein Vorschlag lässt sich vor der Veröffentlichung prüfen. Nur die bestätigte Beschreibung wird als erster Entwurf im neuen Arbeitsstand abgelegt. Kein automatischer Upload von Gespräch, Anhängen oder ungespeicherten Dateien. Abbrechen hinterlässt weder Branch noch PR. „Draft-PR anlegen“ erzeugt einen eigenen Branch mit einem ersten Commit für den Entwurf und PR-Eintrag, damit ein echter Unterschied zur Basis besteht. Ein bereits veröffentlichter Entwurf führt zu seinem PR.

**A3 · Im Baum.** Nach Erfolg den PR als eigenen Knoten am gewählten Gesprächspunkt einfügen. Nummer, Titel und Status sind lesbar. Antippen öffnet die Unterhaltung mit PR-Details. „Auf GitHub öffnen“ und „PR abzweigen“ gehören zu den Aktionen eines veröffentlichten PRs. Die letzte Aktion ist auch direkt am Eintrag im Backlog verfügbar, selbst für einen PR ohne ursprünglichen Chat.

~~~text
Chat · Suche verbessern
├─ Chat · Alternativen
└─ #41 Suchindex                 → main
   ├─ #42 Filter                 → feature/index
   │  └─ #44 Zeitraum            → feature/filter
   └─ #43 Tastaturbedienung      → feature/index
~~~

**A4 · Vom PR abzweigen.** Am Beispiel von #42 zeigt die Vorschau „Basis #42 · feature/filter“. Einen Folgeauftrag eingeben, Titel und Beschreibung prüfen und „Draft-PR anlegen“ tippen. Der neue Arbeitsstand beginnt am bestätigten Stand von #42. #44 zeigt nur die Änderung für den Zeitraum. Ein eigener Chat am neuen PR führt die Arbeit fort. Die Session des Eltern-PRs bleibt unberührt. Jeder Kind-PR bietet wieder dieselbe Aktion. Mehrere Kinder desselben PRs sind unabhängig.

**A5 · Auf schmalen Displays.** Bei 360 px zwischen aufklappbarer Liste und frei verschiebbarer Karte wechseln. Derselbe Zettel bleibt ausgewählt. Über den Pfad „Anfang › #41 › #42“ Vorgänger und Geschwister erreichen. Der erste Chat bleibt der Ausgangspunkt. Kein horizontales Scrollen für die Hauptaktion. Nach erneutem Öffnen bleiben Position, Herkunft und PR-Verknüpfungen erhalten.

## Vertrag und Git-Verhalten

**A6 · Vorschau und Bestätigung.** Den [Gesprächsbaum](../../../src/main/remote-control/branches.ts), die [Verknüpfung von Sessions und PRs](../../../src/main/remote-control/pull-links.ts) und die [Veröffentlichung](../../../src/main/remote-control/idea-publisher.ts) erweitern. Zuerst gemeinsame Schemas und Vertragstests für diese Vorschläge erstellen.

| Operation | Auftrag | Ergebnis |
| --- | --- | --- |
| preview | Projekt und Quelle, entweder Chat mit Nachricht oder PR-ID | Titelvorschlag, Beschreibung, Repository, Sichtbarkeit, Basisbranch, Basis-Commit und Vorschaukennung |
| create | Vorschaukennung, bestätigte Inhalte, Branch und eindeutige Auftrags-ID | PR-ID und URL, Herkunft, Basis, neuer Branch und zugeordneter Chat |
| tree | Projekt und Einstiegsknoten | Chats und PRs mit stabilen Kennungen, Herkunft, aktuellem Ziel und Status |

Der Rechner bestimmt die Basis. Ein freier Chat beginnt am Standardbranch. Bei einem eindeutig mit einem PR verbundenen Chat ist dessen Head die vorgeschlagene Basis. Bei Mehrdeutigkeit die Auswahl verlangen. Für den Einstieg aus einem PR dessen aktuellen Remote-Head verwenden. Heute liefert [idea-pulls](../../../src/main/adapters/github-cli/idea-pulls.ts) den Standardbranch. [Diff-Prüfung und GitHub-Anlage](../../../src/main/adapters/git-cli/idea-publish.ts) müssen dieselbe bestätigte Basis nutzen.

Geräte- und Projektrechte, Schreibrecht, Repository, Sichtbarkeit, offenen Zustand und Head vor dem Schreiben erneut prüfen. Bei verändertem Stand Vorschau erneuern. Fremde Forks ohne unterstützte Basis, gelöschte Branches oder fehlende Rechte mit Grund ablehnen. Nie still auf den Standardbranch wechseln. Bei einem belegten Branch einen anderen Namen anbieten. Nur im neuen Worktree schreiben.

**A7 · Wiederaufnahme.** Den Auftrag mit seiner ID und den erreichten Schritten speichern. Doppeltippen, Abbruch nach dem Push oder verlorene GitHub-Antwort dürfen keinen zweiten PR erzeugen. Vor erneutem Anlegen den existierenden PR anhand Repository, Head und Ziel abgleichen. Bei einem Fehler den erreichten Stand und „Erneut versuchen“ zeigen. Scheitert nur der Chatstart, bleibt der PR erreichbar.

**A8 · Stack pflegen.** Herkunft mit stabiler Projekt- und PR-Kennung speichern. GitHub liefert die aktuelle Basis. Im Baum jeden PR einmal zeigen, zusätzliche Verweise als Links. Zyklen beim Einlesen abbrechen. Nach Merge, Schließen oder Änderung der Basis die Herkunft behalten und das aktuelle Ziel anzeigen. Bei fehlender Basis „Basis prüfen“ mit Link zum PR anbieten. Keine automatische Änderung fremder Branches, kein automatischer Rebase oder Merge.

**A9 · Querverweise (Vorschlag).** Eine Verbindung zwischen zwei bestehenden Zetteln anlegen, von beiden Seiten öffnen und wieder lösen. Weder der Baum noch die Git-Basis wird dabei umgeschrieben.

## Abnahme und Gates

- A10 · In der Variante #karte&pfad bei 360 px „Pfad“ öffnen. Die sieben Stationen führen vom ersten Chat bis „Querverweise“. Zu #383 springen und mit „Zurück zu Querverweise“ zur selben Auswahl zurückkehren. Die Karte verschieben und die Liste öffnen. Auswahl und Herkunft stimmen überein.
- A10 · In #liste&ziel bleibt #387 im Gedankenpfad von #385, obwohl die simulierte Git-Basis #384 ist. Beim Abzweigen „Pfad“ öffnen und schließen. Titel und Kerngedanke bleiben erhalten.
- A3, A5 · Mit einem einzigen Chat starten. Das erste Kind hinzufügen, einen Zweig einklappen und wieder öffnen. Zwischen Liste und Karte wechseln, die ganze Karte einpassen und zum ersten Chat zurückkehren. Kein Zettel zeigt vor dem Antippen den Gesprächsverlauf.
- A8, A9 · Im Beispiel mit geänderter Basis #385 öffnen. Die Herkunft bleibt #387, die Git-Basis ist #384. Von „Geräte koppeln“ über einen Verweis zum Watcher und zurück springen. Den Verweis lösen. Beide Zettel und ihre Position im Baum bleiben erhalten.

- A1–A3 · An einer älteren Antwort starten und abbrechen. Dann bestätigen. Genau ein neuer PR hängt an dieser Antwort. Spätere Nachrichten und lokale Änderungen fehlen im veröffentlichten Entwurf.
- A4–A5 · Den Beispielbaum vom Handy aufbauen, dabei einmal aus dem Backlog starten. Nach Neuladen die Ziele aller vier PRs und die isolierten Diffs prüfen. Von #44 über #42 und #41 zu #43 wechseln.
- A6–A7 · Während der Vorschau den Elternbranch ändern. Erneute Bestätigung verlangen. Nach dem Push die Verbindung unterbrechen und wiederholen. Genau ein Kind bleibt bestehen.
- A8 · #41 mergen und #42 separat schließen. Herkunft bleibt sichtbar, ein fehlendes Ziel wird benannt, kein Branch wird automatisch umgeschrieben.

Vor der Umsetzung den Clickdummy mit dem Nutzer abstimmen und das Verhalten bei bestehenden PRs ohne Minimap-Eintrag festlegen. Der Entwurf setzt weder Watcher noch den CLI-Server voraus.
