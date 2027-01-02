# Der Session-Dienst: Entwurf

**Entwurf des Architekten, 28. Dezember 2026**, gelesen am Stand `024e82762a`, nichts davon ausgeführt. Am 30. Dezember auf `3067d0e078` an [ADR 0067](../../../docs/adr/0067-was-zu-einem-chat-gehoert.md) und die Ablage je Chat (remote-control/375) angepasst. Er füllt aus, was [ADR 0066](../../../docs/adr/0066-zielbild-der-session.md) entscheidet, mit den Antworten des Nutzers E395 bis E402 im [Plan](zielarchitektur.md). Gebaut wird er mit den Tickets aus [Paket 20](../pakete/20-session-kern-zielbild.md), vor allem sessions/105 bis 109, 111 und 126.

Der Dienst ist die einzige Stelle, die Sessions anlegt, fortsetzt, anhält, archiviert und löscht. Er vergibt das Schreibrecht und schreibt als Einziger ins Register.

## Schnittstelle

Der Dienst liegt in `src/main/sessions/session-service.ts` und hat drei getrennte Sichten. Jeder bekommt nur die, die er braucht.

| Sicht | Wer | Was |
| --- | --- | --- |
| Aufträge | das Tor und der Kern | `begin`, `resume`, `stop`, `settle`, `rename`, `archive`, `restore`, `remove` |
| Meldungen | Harness, Terminal-Verwaltung, Listen der Anbieter | `started`, `live`, `ended`, `unclear`, `handle`, `activity`, `listed` |
| Lesen | alle übrigen | `get`, `snapshot`, `subscribe` |

- **`begin`** legt eine native Session oder eine Terminal-Session an. Es nimmt Ort, Anbieter, Konto, Agent, Starter, Verweis, Anfragekennung und Auftrag.
- **`stop`** hält an; mit `force` beendet es hart. **`settle`** klärt eine unklare Session. **`remove`** löscht und nimmt mit `provider` das Gespräch beim Anbieter mit.
- Jeder Auftrag antwortet mit der Session oder einem Grund aus einer geschlossenen Menge.
- Eine Meldung nennt, was gesehen wurde, nie den Zustand. Den Zustand entscheidet der Dienst.
- `createSessionOwnership` wird Teil des Dienstes. `nextAccess` bleibt der Schiedsrichter der Terminals und holt den Zaun beim Dienst.

## Ein Start

1. **Prüfen:** Der Dienst lehnt ab, was sich ohne Warten ablehnen lässt, und belegt Anfragekennung und Start (`beginStart`).
2. **Eintragen:** Er bestimmt den Ort, nimmt das Schreibrecht, speichert den Eintrag als `starting` und wartet, bis das Speichern bestätigt ist.
3. **Übergeben:** Er vermerkt „übergeben“ am Eintrag. Erst danach entsteht der Prozess, oder die Nachricht geht an den Anbieter.
4. **Bestätigen:** Kennung, Prozessnummer und Startzeit kommen dazu, und die Session ist `live`.

Heute schreibt `flush()` erst im nächsten Microtask und protokolliert einen Fehler nur. Der Dienst braucht ein `commit()`, das ein Ergebnis zurückgibt. Scheitert es, startet nichts; der Grund heißt `storage`.

Bei einer nativen Session mit erstem Auftrag steht der Auftrag in der Datei des Chats, nachdem der Eintrag gespeichert ist und bevor „übergeben“ vermerkt wird.

| Absturz | Was danach gilt |
| --- | --- |
| vor dem Speichern des Eintrags | Es gibt nichts. |
| nach dem Speichern, vor „übergeben“ | Es wurde sicher nichts gesendet. Der nächste Start räumt den Eintrag weg. |
| ab „übergeben“ | Die Session ist unklar. |

Ohne den Vermerk „übergeben“ wären der zweite und der dritte Fall nicht zu unterscheiden.

## Zustände

Bis sessions/115 heißen die Zustände wie heute.

| Von | Nach | Wann |
| --- | --- | --- |
| `starting` | `live` | Der Start ist bestätigt. |
| `starting` | `ended` | Er wurde sicher abgelehnt; der Eintrag geht weg. |
| `starting` | `unclear` | Der Ausgang ist ungewiss. |
| `live` | `ended` | Nur mit Beleg für das Ende. |
| `live` | `unclear` | Das Ende lässt sich nicht belegen. |
| `ended` | `starting` | Nur durch `resume` mit Schreibrecht. |
| `unclear` | `ended` | Der Prozess ist nachweislich weg, oder der Nutzer sagt Ja. |
| `unclear` | `live` | Der Prozess lebt und ist wieder angebunden. |
| `unreconciled` | `live`, `ended` oder `unclear` | Durch den Abgleich nach einem Neustart. |

**Rang der Belege:** Widersprechen sich Quellen, gilt zuerst das eigene Prozessende, dann der Harness, dann die Liste des Anbieters, zuletzt das Ja des Nutzers.

**Späte Meldungen:** Jede Meldung nennt den Start, zu dem sie gehört; dafür trägt jeder Eintrag einen Zähler. Eine Meldung zu einem früheren Start zählt nicht. Bei einer Liste zählt der Beginn der Abfrage. Sonst setzte eine späte Liste einen beendeten Chat über `updateLifecycle` wieder auf `live`.

## Unklare Sessions, Anhalten und Löschen

`unclear` und eigene Einträge mit `unreconciled` sperren das Schreibrecht wie heute.

**Klären (`settle`, E395):** Der Dienst prüft zuerst Prozessnummer und Startzeit. Ist der Prozess weg, ist die Session beendet und der Chat ruht. Lebt er, bietet Minimap das Anhalten an. Lässt es sich nicht belegen, genügt das Ja des Nutzers. Heute gibt `confirmLost` ohne diese Prüfung frei.

Das Muster für den Beleg gibt es schon: `turnOwners` und `TurnProcess` (`src/main/sessions/session-owners.ts`, `src/main/ports/session-file.ts`). Die Angaben liegen in derselben Datei neben den Zeilen, unter eigenem Schlüssel; `format` bleibt 1.

**Anhalten (`stop`, E399):** zuerst sanft. Endet der Prozess nach einigen Sekunden nicht, lautet die Antwort „reagiert nicht“. Hart beendet ihn Minimap nur auf Klick des Nutzers (`force`, mit `killTree`).

**Löschen (`remove`, E400, E402):** Arbeitet der Chat, wird er nach einer Frage zuerst angehalten. Scheitert das, wird nichts gelöscht. Danach gilt ADR 0067, und das ist für native Chats schon gebaut (remote-control/382): Der Speicher der Chats merkt zuerst die Kennung vor, dann räumt `src/main/sessions/chat-remains.ts` die übrigen Bestände, den Eintrag im Register und bei Ollama das Gespräch. Nach einem Abbruch räumt der nächste Start zu Ende.

Der Dienst baut keinen zweiten Löschweg und keinen eigenen Vermerk am Eintrag. `remove` hält den Chat an, prüft das Schreibrecht und ruft diesen Weg. Neu bleiben das Anhalten vorher, Terminal-Sessions und die ausdrückliche Wahl, das Gespräch beim Anbieter mitzulöschen (E378). `begin` und `resume` fragen den Vermerk unmittelbar vor der Übergabe: Unter einer gelöschten Kennung startet nichts.

## Umstellen ohne zwei Schreiber

1. **sessions/105:** Der Dienst besitzt Register und Schreibrecht, die alten Wege melden nur noch. Ab hier gibt es eine Stelle, gleich wer startet.
2. **sessions/106:** Native Starts wechseln, zuerst Handy und Katalog, die schon hinter dem Tor liegen, dann das Fenster, dann die Starts aus dem Kern. Je Aufrufer ein Commit, und der alte Weg geht im selben Commit.
3. **sessions/107:** Terminal-Starts wechseln ebenso; der Eintrag steht vor dem Prozess.
4. **sessions/108 und 126:** Fortsetzen, Anhalten und Klären, danach Umbenennen, Archivieren, Wiederherstellen und Löschen.
5. **sessions/109:** Autopilot, Workflows und Inbox gehen durch das Tor.

Ein bekannter Rest bleibt: `session-links.ts` schreibt bis sessions/99 in dieselbe Datei. In sessions/103 steht das als benannte Ausnahme.

## Was jeder neue Weg können muss

Je Aufrufer ist das ein Kriterium in sessions/106 und 107.

| Aufrufer | Was der alte Weg konnte |
| --- | --- |
| Fenster | Ordner teilen (`attended`), Anhänge, Arbeitsstand, Blick des Fensters |
| Handy | Rechte bis kurz vor der Übergabe, Branch nach einem Fehlschlag, `alreadyStarted` |
| Katalog | `source`, Worktree, Pull Request, `previous` |
| Starts aus dem Kern | `parentLink`, gleiches Konto |
| Terminal | Rückfragen, Fortschritt, `provision`, `directCommand` |
| Autopilot | Limits, Zeitgrenze, belegter Ordner |

- `catalogStart` geht heute beim Ende der Session verloren; das eigene Feld aus sessions/104 ersetzt es.
- Der Grund am leeren Kind (`parentLink.failure`) geht künftig an den Aufrufer. Die Teamansicht ist darauf zu prüfen.

## Daten und Rückweg

- Es gibt keinen Umzug auf einmal. Neue Felder stehen nur im Register; dort schützt sie sessions/102.
- Entwürfe fasst der Dienst nicht an (sessions/110).
- Den Rückweg für Chats beschreiben ADR 0067 und remote-control/375. Eine ältere App zeigt einen halb gelöschten Chat wieder an. Das kommt mit dem Code in `docs/breaking-changes.md`.

## Offen

Ist die Registerdatei nicht beschreibbar, startet nichts Neues, der Grund steht als Satz da, und laufende Chats arbeiten weiter (E403).
