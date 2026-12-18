# M15 · Umsetzungslauf

17.12.2026 · Freigabe durch den Nutzer: das ganze Feature M15 aus PR #100 mit `implement-feature` umsetzen. Grundlage sind [Plan](m15-plan.md), [Entscheidungen](m15-entscheidungen.md) und [Clickdummy](../prototype/m15/README.md).

- **Branch:** `feature/m15-arbeitsstaende` in `.claude/worktrees/m15-arbeitsstaende`, aus PR #100 (Stand 75ff93c93) mit `main` (3653c7f8c) zusammengeführt. Startcommit für die Gesamtprüfung: siehe erster Commit nach diesem Dokument. Der Nutzer führt den Branch selbst zusammen.
- **Speicher:** `node:sqlite` aus Electron nach [47](../research/m15/47-speicher.md), keine neue Abhängigkeit.
- **Review 60:** unabhängiger Prüfer mit vorab festgehaltenen Sollfällen, festem Commit, `npm run check` und gezielten E2E. Sperrende Befunde werden behoben und neu geprüft. Erst ein positiver Prüfentscheid öffnet Welle 9. Bleibt er negativ, hält der Lauf an.
- **Zurückgestellt:** 76 und 77 brauchen den Prüffluss aus PR #68 (offen). Damit warten 39 und 73.
- **Dächer 37 und 38:** keine eigene Umsetzung. Am Ende anhand der Nachweise abhaken und reale Anbieternachweise als offen benennen.

## Wellen

| Welle | Tickets | Braucht |
| --- | --- | --- |
| 1 | 49, 52 | Welle 0 (erledigt) |
| 2 | 50 | 49 |
| 3 | 51 | 50 |
| 4 | 53 | 51 |
| 5 | 54, 55, 74 | 53 |
| 6 | 56, 57 | 55, 54 |
| 7 | 75 | 57, 74 |
| 8 | 58, danach 59 | 75, 58 |
| Prüfung | 60 | 52, 56, 59 |
| 9 | 61, 63 | 60 |
| 10 | 62, 65, danach 64 | 61, 63, 61 + 63 |
| 11 | 66, 67, 70, 72 | 64, 64, 62 + 64 + 65, 62 + 64 |
| 12 | 68, 69, 71 | 67, 66, 70 |
| Abschluss | 37, 38 | 65, 37 + 71 |

## Stand

Der Fortschritt steht in den Tickets (`stage`, `## Comments`) und in den Commits `native-agent-sessions/<NN>: …`.

18.12.2026 · Nutzerentscheid: Nach grüner Gesamtprüfung (`npm run check`, `quality:change`, E2E) `feature/m15-arbeitsstaende` in den Branch von PR #100 bringen, `main` mergen (kein Rebase, kein Force-Push), pushen, Draft aufheben und CI grün bekommen. Nach `main` merged nur der Nutzer.

18.12.2026 · Präzisierung des Nutzers: Den Draft erst aufheben, wenn das ganze Inkrement umgesetzt ist, also auch 76, 77, 39 und 73, die am Prüffluss aus PR #68 hängen. Reviewt wird das Inkrement als Ganzes.

18.12.2026 · PR #68 ist in `main` (6b987b634) und per Merge im Feature-Branch (bcfa18f2b). Damit sind 76, 77, 39 und 73 wieder im Lauf: 76 nach 60 (Welle 9), 77 nach 62 und 76, 39 als Dach nach 68, 69, 72 und 77, 73 als unabhängige Gesamtprüfung zuletzt. `check:fast` auf dem Branch vor dem Merge: grün (14.986 Tests).

18.12.2026 · Nutzerentscheid: Kein Zwischenreview. Review 60 entfällt als Sperre vor Welle 3 und wird mit der Gesamtprüfung am Ende zusammen ausgeführt, über das ganze Ergebnis (60 und 73 gemeinsam, Sollfälle aus `m15-pruefung-60-sollfaelle.md` gelten weiter). Nachbesserungen sammeln und am Gesamtstand iterieren statt je Ticket.

## Sammelliste für die Gesamtprüfung

- 52: ältere Fassungen lesen die neue Messung als beschädigt.
- 55: Rückgängig nur für die letzte Ablehnung; Kombinationsentwurf nur im Speicher.
- 58: Vorschlagsreihenfolge nach Ticket/Feature ohne Aufrufer; neuer Worktree mit Kontext fehlt; E2E Route 03 fehlt (kein Fake-Nativanbieter im E2E); Fokus/Entwürfe beim Wechsel Git/Terminal/Studio unbewiesen.
- 61: Agentenbeiträge senden kein Ereignis (66/69 müssen `suggestionsChanged`/`changed` senden); Aufgabe abhaken: Zugang direkt, Entfernen aus offenen Aufgaben nur Vorschlag – Produktverhalten prüfen; Zeilen in `suggestions`/`contributions` beim endgültigen Löschen (72); Store erlaubt Ablehnen im pausierten Stand, Oberfläche sperrt alles; Clickdummy zeigt eine Liste „Offene Änderungen“, gebaut ist ein Abschnitt „Vorschläge“.
- 63: Gesprächsausschnitte als Quelle nicht modelliert (nur Abschnitte).
- 75: aktuelle Arbeitskopie nicht über Neustart; Worktree-Zeilen ohne Anzahl.
- Allgemein: Timeouts in EnvironmentView-Tests unter Last (teils auch auf der Basis) – in `npm run check` klären.
- 62: CI ohne Quelle; Verdichtung ohne eigenes NativeEvent.
- 64: Reiter „Ableitungen“ ohne Clickdummy-Vorlage; keine eigenen Ereignisse.
- 65: Größe gesendeter Fassungen unbekannt (bei Reservierung speichern?); Ereignis nach `settleSources` fehlt; Clickdummy zeigt Schätzung.
- 59: Einstieg „Arbeitsstand aus Chat“ im Session-Menü statt am Eingabefeld (Clickdummy).
- 66: kein Adapter qualifiziert (Werkzeuge `unsupported`, Textweg); Werkzeuglesen ohne Quellverwendung; vorläufige Zielfreigabe des Textwegs schreibbar.
- 77: Backlog-Verhalten aus #68 geändert (Serie nach Pause, „Serie schließen“) – Regression gegen #68 prüfen; Kontowechsel nicht modelliert; Prüfchat-Threads nicht je Projekt; „Prüfung fortsetzen“ auch ohne Verknüpfung des Kopftickets.
- 66: Grenzverstoß `main/work-contexts/agent-tools.ts` → `main/page/publish.ts` (fallow boundaries).
- 72: zurückgespielte Datenbankkopie bringt Gelöschtes zurück (dokumentiert, nicht gesichert); Knopf neben Lebenszyklus statt hinter dem Zustandswort (Clickdummy).
- 70: gelöschter Arbeitsstand lässt den Übergabe-Chip ohne Hinweis verschwinden (kein `deleted_refs`-Eintrag) – mit 72 abstimmen.
- 68: Löschen leert Austausch-/Abgleich-Stores im Renderer nicht; Komplexität `compute` in exchange-import.ts ungeprüft.
- 69: nur Claude-Terminals; paketierte Builds ohne MCP-Zugang (runAsNode-Fuse aus).
- 71: unklares Ergebnis sperrt bis zum nächsten normal beendeten Lauf; Doppelerkennung heuristisch; „nachher“-Wert aus späterem Lauf.
- oxlint-Befund in `tests/unit/main/work-contexts/exchange-import.test.ts` (aus 68).
