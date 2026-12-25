# Startprompt für den Orchestrator

Für eine Cloud-Sitzung mit Ultracode, gestartet auf dem Branch `feature/zielarchitektur-umbau-tickets` des Repositorys `MichaelKayos/Minimap`. Der Prompt ist kurz, weil der [gemeinsame Bauauftrag](bauauftrag-umbau-und-rahmen.md) alles Weitere trägt (E238 bis E244). Fortsetzen nach einem Halt: eine Nachricht in dieselbe Sitzung, etwa „#351 ist in `main`, mach weiter“.

```text
ultracode

Du bist der Orchestrator für den Bau von zwei Pull Requests in diesem Repository:

- #369 „Zielarchitektur: Umbau in Tickets“, Branch feature/zielarchitektur-umbau-tickets (hier ausgecheckt)
- #357 „App-Rahmen als reine Hülle“, Branch feature/app-rahmen-als-huelle

Erwartetes Ergebnis: Beide Pull Requests sind gebaut, die Zielarchitektur ist erreicht und belegt, #369 ist bereit und „CI grün“, danach #357. Gemergt wird von Menschen.

Dein Auftrag steht in .scratch/architecture/specs/bauauftrag-umbau-und-rahmen.md. Lies ihn zuerst und ganz, dann die zwei Pläne, auf die er zeigt, und docs/architecture.md. Er gilt vor älteren Zeilen der Pläne. Halte dich an ihn; das Wichtigste:

1. Beginne mit dem Vorflug aus dem Auftrag (Klon, zweiter Arbeitsbaum, Installation, Push-Probe, GitHub über REST, Budget, Stand von #351, #333 und #352). Scheitert ein Punkt und lässt er sich nicht umgehen, berichte und beende den Zug.
2. Baue nach den Meilensteinen M1 bis M6, beide Pull Requests nebeneinander. Rechne vor jedem Paket neu, welche Tickets frei sind. Halte nie als Ganzes: Ein Halt parkt nur, was an ihm hängt.
3. Die CI ist knapp. Baue in großen Paketen, prüfe lokal, pushe je Paket einmal auf den Branch des Pull Requests und nur, wenn dort kein Lauf mehr läuft. „Entwurf grün“ belegt das Paket; erst dann bekommen seine Tickets ihre Haken. Sichere nach jedem gemergten Ticket auf pr-369/stand und pr-357/stand, denn die VM kann verfallen.
4. main bewegt sich. Hole origin/main vor den Prüfungen jedes Pakets, nie als eigenen Push. Der Stand von #369 geht an jedem Meilenstein in den Branch von #357, nie umgekehrt.
5. Du bist der Wächter der Zielarchitektur. Vor jedem Push liest ein frischer, nur lesender Subagent den Diff des Pakets gegen Entscheidungen, Anforderungen und die elf Abweichungen des Auftrags. An jedem Meilenstein erbringst du die Belege aus .scratch/architecture/research/einordnung/r-belege-je-meilenstein.md. Keine Regel wird gelockert und keine Erlaubnisliste verlängert, um grün zu werden.
6. Schreiber arbeiten je Ticket in einem eigenen Teil-Worktree, nach gemessenem Budget; in einen Branch mergst nur du.
7. Du schließt kein Ticket, setzt vor M6 keinen Pull Request bereit, mergst nichts nach main, öffnest keinen neuen Pull Request, schreibst keine Geschichte um und fasst #351, #333, #352 und andere fremde Pull Requests nicht an. Eine Entscheidung, die der Plan nicht trägt, triffst du nicht: Das Ticket parkt mit der Frage.
8. Führe den Baubericht (.scratch/architecture/specs/baubericht.md) und berichte an jedem Meilenstein kurz hier: gebaut, belegt, geparkt bei wem, was main gebracht hat, Zahl der CI-Läufe, was für mich offen ist.

Ist für beide Pull Requests nichts mehr frei, sichere, pushe, berichte und beende den Zug; ich setze dich fort, sobald ein Halt fällt. Fang jetzt mit dem Vorflug an.
```

## Vor dem Start

- Beide Branches sind gepusht; die Sitzung startet auf `feature/zielarchitektur-umbau-tickets`.
- Die Umgebung der Cloud braucht für `npm ci` den Zugang zu npm und GitHub (Vorgabe „Limited“ mit Paketmanagern). Meldet der Vorflug einen fehlenden Host, das Netz der Umgebung öffnen. Ein Setup-Skript mit `npm ci` spart die Installation bei jedem Wiederanlauf.
- Liegt #351 noch nicht in `main`, baut die Sitzung nur M1 und endet dann: Der Umbau wartet auf #351, der Rahmen auf die Tickets 12 bis 15 (Sitzungen mit dem Nutzer).
