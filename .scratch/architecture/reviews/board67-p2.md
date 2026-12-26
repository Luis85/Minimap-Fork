# Board-Befehle für Agenten: Behebung M2-5 bis M2-8, M2-46, M2-47

Vom zweiten Review übernommen (Befunde in `m2-board-operationen.md` auf `pr-369/reviews-m2`). Geprüft: `273a7d777c95213e70fc71f12f842a1292d8a671` (`pr-369/befunde-board67-5`) gegen `1ebc12e5f`, 26. Dezember 2026. Zwei Prüfer, ein Gegenprüfer, der Diff von mir gelesen.

**Urteil nach der Behebung: frei auf `da306a104fb1572e3f7c606beaf3a2e044046286`**, siehe [Nachprüfung](#nachprüfung). Zuvor hielt das Paket auf `273a7d777` wegen BOARD67-11; davon handelt der Rest.

| Befund | Stand |
| --- | --- |
| M2-5 | weg für 2000 Tickets; bei 500 Features stimmt nur der Text nicht (BOARD67-12) |
| M2-6, M2-7 | weg; Tests ohne die Behebung rot |
| M2-8 | Namen und Rat bei `reply-too-large` weg; Nummern über Verweise nur, wenn `issues/` im Hauptordner besteht (BOARD67-11) |
| M2-46, M2-47 | weg. Genau vier Lagen wechseln von gesperrt zu frei, alle von M2-46 oder M2-47 verlangt. Sagt eine gelesene `spec.md` im Hauptordner oder das Board „eingestellt“, bleibt gesperrt |

## BOARD67-11 (P1, owner improvement): Zwei Warteschlangen für denselben Ordner, solange `issues/` im Hauptordner fehlt

- **Regel:** Eine Nummer wird nicht doppelt vergeben (M2-8). Kommentar von `numbersKey`: Hauptordner und Worktree „teilen sich die Nummern“. Ein schwächerer Schutz ist P1.
- **Stelle:** `src/main/workflow/board.ts`, `numbersKey`; genutzt in `createTicket` (`write-ticket.ts`).
- **Beleg:** `.scratch/eins` ist ein Verweis auf `docs/eins`, `issues/` fehlt im Hauptordner. Ein Bug aus einer Prüfung entsteht im Worktree, fast zugleich ein Ticket im Hauptordner. `resolve` antwortet erst `absent`, der Schlüssel ist dann der genannte Pfad; nach dem Anlegen ist es der des Ziels. Ergebnis `01-wt.md` und `01-haupt.md`: ohne künstliche Verzögerung in 3 von 14 Läufen, auf der Basis in keinem. Liegt `issues/` nur im Worktree und zeigen zwei Features auf denselben Ordner, vergeben beide Fassungen doppelt.
- **Einordnung:** sehr selten, nichts geht verloren. Der Rückschritt ist trotzdem neu.
- **Vorschlag:** bei `absent` den aufgelösten Pfad nehmen: `queueKey(found.path, '')`. In der Probe waren danach beide Lagen weg (0 von 14, 0 von 12). Dazu ein Test: Verweis, `issues/` fehlt im Hauptordner.

## P2, owner improvement

- **BOARD67-12:** *Die Beschreibung im Katalog ist der Vertrag für CLI und MCP.* Sie verspricht `overLimit` „above 500 features“. Für das 501. Feature antwortet `board.create-ticket` aber `not-found`, ohne zu schreiben. Vorschlag: auf 2000 Tickets beschränken, bei `not-found` die Grenze nennen. Der Zweig `truncated.features` in `overLimit` und der für ein unlesbares Ticket bei gekürztem Board haben keinen Test.
- **BOARD67-13:** *Neues Verhalten braucht einen Test.* Einstellen und Wiederbeleben ändern jetzt auch Tickets wie `05-was?.md`. Das ist richtig, vorher blieben sie still stehen; die Rücknahme in `write-sunset.ts` macht aber keinen Test rot.

## Läufe

Auf dem Probe-Merge mit `stand-m2` `692dfe717`, konfliktfrei, alles grün: 1400 Regeltests, Typen (node, web, E2E), Format, oxlint, `quality:static`, `quality:change`, 5878 Unit-Tests zu Board, Workflow, Agenten-API und Routen, E2E 14 von 14 (Import, Anlegen, Verschieben, Ordnen, Prüfen). Zwei davon brauchen einen wirksamen Schreibschutz und liefen darum ohne das Vorrecht von root.

Geänderte Erwartungen gelesen, keine gelockert. Keine Datei der Gesichter geändert (Kriterium 4). **Nicht geprüft:** Windows, macOS, CI, Absturz mitten im Schreiben. BOARD67-11 ist an `createTicket` nachgestellt, nicht über die Oberfläche.

## Nachprüfung

`da306a104fb1572e3f7c606beaf3a2e044046286`, auf dem Probe-Merge mit `stand-m2` `48e774d353e28fc14dc2a222c7ca8af39f8e953a`, konfliktfrei.

- **BOARD67-11 erledigt.** `numbersKey` nimmt den wirklichen Ordner darüber, solange `issues/` fehlt. Beide Lagen selbst nachgestellt (Bug im Worktree neben Ticket im Hauptordner; zwei Verweise auf denselben Ordner, zwölf Tickets zugleich): in drei von drei Läufen keine doppelte Nummer. Mit dem alten `numbersKey` scheitern beide Proben und zwei Tests des Pakets.
- **BOARD67-12 erledigt.** Der Katalog nennt bei `not-found` die Grenze von 500 Features. Der Zweig für Features blieb und hat jetzt einen Test, der für Unlesbares auch; jede Rücknahme macht einen rot.
- **BOARD67-13 erledigt.** Test für das Einstellen da, Rücknahme macht ihn rot.
- Damit sind auch **M2-5 bis M2-8, M2-46 und M2-47** erledigt, bis auf den Rest in BOARD67-14.

Grün: 1400 Regeltests, Typen (node, web, E2E), `quality:static`, `quality:change`, oxlint, Format, 4031 Unit-Tests zu Board, Workflow, Agenten-API und Routen. E2E nicht wiederholt (14 von 14 auf `273a7d777`); CI steht aus.

**BOARD67-14 (P2, owner improvement, bestand vorher):** *Eine Nummer wird nicht doppelt vergeben.* Zeigen zwei Features nur im Worktree auf denselben Ordner, bleibt eine doppelte Nummer möglich, weil `numbersKey` nur den Hauptordner fragt. Von Improvement gemeldet, von mir am Code gelesen, nicht nachgestellt. Hält nichts auf.
