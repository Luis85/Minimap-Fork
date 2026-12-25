# Doku-Bündel des Umbaus und Einordnung von #79

Ein Prüfer und ein Gegenprüfer, 25. Dezember 2026.

## Doku-Bündel `654e9eefd` (`pr-369/agenten-zugriff-31`)

**Alle dreizehn Punkte sind weg, darf gemergt werden:** ABGLEICH-2 bis 5, 7 bis 9, AZ31-10, REL-13, 15, 25, 34, 47. Zahlen nachgezählt, die Anleitung zum Projekt-Kit am Kit ausprobiert. Kein Kriterium, kein Haken und keine `expect`-Zeile geändert.

- **E145:** Regel und Ausnahme stehen wortgleich da. In der Klammer wurde aus „vor allem die Interaktionen“ das abschließende „das sind die Interaktionsseiten“. Das stimmt mit dem Code überein; der Nutzer erfährt es, weil es die Zeile seiner Entscheidung ist.
- **Nach dem Merge von #79** zählt die Gegenrichtung Domäne zu Vertrag 81 statt 78 (`docs/architecture.md:188`).

| Befund | Stelle | Was | Vorschlag |
| --- | --- | --- | --- |
| DOKU-1 (P2) | `GLOSSARY.md:384`; `docs/agents/issue-tracker.md:59`, `docs/agents/pull-requests.md:3` | Das Glossar lässt einen Agenten `fastlane` auf Wunsch setzen, E258 und E264 sagen „nur der Mensch“ | Glossar angleichen. Ob ein ausdrücklicher Auftrag über Datei oder `gh` erlaubt bleibt, fragt der Art-Director den Nutzer |
| DOKU-2 (P2) | erweiterungen/81, Zeile 7; Plan Z. 1275 | erweiterungen/65 fehlt als Blocker, das Ticket gilt als baureif | eintragen; den überholten Satz zu `machine` streichen |
| DOKU-3 (P2) | git/19, git/21, workflow-board/86 | Die zwei Operationen zu `fastlane` hat kein Ticket: 19 lehnt ab, 86 verweist auf 19, 21 weiß nichts | in git/21 mit dem Merkmal „nur der Mensch“ aufnehmen |

## Einordnung von #79 (Vorschlag V24, `a68a5a3af`)

Die Bau-Sitzung hat diesen Commit zurückgezogen, der Art-Director ordnet selbst ein. **Kein Urteil über den Commit.** Was die Prüfung ergab, gilt für jede neue Fassung; es muss vor dem Bau von erweiterungen/57 stehen und hält M1 nicht auf.

- **EINORDNUNG79-1 (P1 am Vorschlag).** `whiteboardProfile` sind zwei Dokumente, die nur die Erweiterung liest und schreibt. Nach E137 und E165 ist das der Dienst `profile` (erweiterungen/68), kein eigener Port.
- **EINORDNUNG79-2 (P1 am Vorschlag).** `canvas` nutzt `files` und `images` seit #79 auch auf einem Ordner in den App-Daten (persönliche Boards). Der Dienst `files` stellt dort keine Wurzel aus (E138, „Keine vierte Wurzel in den App-Daten“). „Fünf Einträge fallen, zwei bleiben“ stimmt also nicht. Nach der Einordnung braucht es dafür einen eigenen Port; eine vierte Wurzel müsste der Nutzer entscheiden.
- **EINORDNUNG79-3 (P2).** 23 Einträge ohne Einordnung: 18 Anfragen, 2 Nachrichten (`show`, `watch-files`), 2 Ereignisse und `whiteboards.list-project`. app-whiteboards/08 und 09 nennen nur `list`, `open` und `save`. Zu klären ist auch, welche Stufe und Umgebung für persönliche Boards gelten.

**Nachtrag, 14:30 UTC (Art-Director).** DOKU-1: Den Vorrang vergibt nur der Mensch; ein Agent trägt ihn höchstens ein, wenn der Mensch es für genau dieses Stück aufträgt, nie über eine Operation. So dem Nutzer berichtet, mit Einladung zum Widerspruch; Glossar und Anleitung gleicht die Bau-Sitzung an. EINORDNUNG79-1 ist strittig: Mit dem Dienst `profile` entstünde ein Kreis der Blocker 57, 68, 95, 57. Der neue Entwurf stellt beide Wege gegenüber; beim Urteil zuerst den Kreis nachprüfen.

**DOKU-1 bis 3, Nachprüfung (14:32 UTC):** `d0da9f0653d9656d47811350c347b0323114400e` (`pr-369/git-21`), von mir gelesen: **alle drei weg, darf gemergt werden.** Glossar und Anleitung stimmen mit E258 und E264 überein, erweiterungen/65 steht als Blocker an 81 und schließt dort keinen Kreis. git/21 hat ein neues, strengeres Kriterium für `fastlane`, kein altes ist geändert. V23 gilt als Entscheidung des Art-Directors, die der Nutzer bei der Abnahme ändern kann. Dass ein Agent bei `claims` und `stack` nur seinen Ordner sieht (git/14, workflow-board/88), folgt aus dem dritten Kriterium dort.

**Nachtrag, 14:33 UTC:** `b527017ffe8c0729fa05d1c9329efd9236d9f41a`, ein Commit auf `d0da9f065`, von mir gelesen: **darf gemergt werden** und ersetzt `d0da9f065` als Endstand. Anleitung, agenten-zugriff/38 und 43 geben die Entscheidungen richtig wieder. DOKU-4 (P2): In 43 steht der Weg eines Stroms über das Fenster nur unter `## Comments`; ohne eigenes Kriterium belegt ihn dort niemand. Vorschlag: ein Kriterium (das Fenster abonniert über `gate.subscribe`, mit seiner Verbindung endet das Abonnement), bevor 43 beginnt.
